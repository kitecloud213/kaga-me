import { DatabaseSync } from 'node:sqlite';
import type {
  ActionCategory,
  ActivityLogRecord,
  CharacterJobState,
  CharacterSkillState,
  CharacterState,
  GameData,
  ProjectSeed,
  RoomFloorDef,
  RoomPlacement,
  UserRecord
} from './types';

export interface RoomRuntimeState extends RoomFloorDef {
  placements: RoomPlacement[];
  updatedBy: string | null;
  updatedAt: string | null;
}

export interface CharacterBundle {
  user: UserRecord;
  character: CharacterState;
  jobs: CharacterJobState[];
  skills: CharacterSkillState[];
  todayCategoryCounts: Record<string, number>;
  lifetimeCategoryCounts: Partial<Record<ActionCategory, number>>;
  recentLogs: ActivityLogRecord[];
}

export interface KagaDb {
  listUsers(): UserRecord[];
  getCharacterBundle(userId: string, today?: string): CharacterBundle | null;
  saveCharacterState(
    char: CharacterState,
    jobs: CharacterJobState[],
    newSkill: { skillId: string; unlockedAt: string } | null,
    log: {
      sourceType: string;
      actionId: string;
      category: string;
      expGained: number;
      statDelta: Record<string, number>;
      glimmerSkillId: string | null;
      localDate: string;
      createdAt: string;
    } | null
  ): void;
  switchCharacterJob(userId: string, jobId: string): boolean;
  getRoomsState(): RoomRuntimeState[];
  saveRoomPlacements(roomId: string, placements: RoomPlacement[], updatedBy: string): void;
  setZonePrivacy(roomId: string, zoneId: string, isPublic: boolean): void;
  getRoomPublishHistory(userId: string, localDate: string): { lastRewardedAt: string | null; dailyCount: number };
  listProjects(): ProjectSeed[];
  updateProjectProgress(id: string, progressPct: number, status?: string): ProjectSeed | null;
  close(): void;
}

export function getLocalDateString(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createDatabase(dbPath: string, data: GameData): KagaDb {
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      handle TEXT NOT NULL,
      display_name TEXT NOT NULL,
      has_eink_device INTEGER NOT NULL DEFAULT 0,
      exp_multiplier REAL NOT NULL DEFAULT 1.0,
      avatar_seed INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS characters (
      user_id TEXT PRIMARY KEY,
      level INTEGER NOT NULL,
      total_exp INTEGER NOT NULL,
      current_job_id TEXT NOT NULL,
      hp INTEGER NOT NULL,
      max_hp INTEGER NOT NULL,
      mp INTEGER NOT NULL,
      max_mp INTEGER NOT NULL,
      str INTEGER NOT NULL,
      dex INTEGER NOT NULL,
      int INTEGER NOT NULL,
      rep INTEGER NOT NULL,
      status_state TEXT NOT NULL DEFAULT 'normal',
      focus_buff_charges INTEGER NOT NULL DEFAULT 0,
      last_reset_date TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS character_jobs (
      user_id TEXT NOT NULL,
      job_id TEXT NOT NULL,
      mastery_star INTEGER NOT NULL DEFAULT 0,
      job_exp INTEGER NOT NULL DEFAULT 0,
      is_unlocked INTEGER NOT NULL DEFAULT 0,
      PRIMARY KEY (user_id, job_id)
    );
    CREATE TABLE IF NOT EXISTS character_skills (
      user_id TEXT NOT NULL,
      skill_id TEXT NOT NULL,
      unlocked_via_glimmer INTEGER NOT NULL DEFAULT 1,
      unlocked_at TEXT NOT NULL,
      PRIMARY KEY (user_id, skill_id)
    );
    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      source_type TEXT NOT NULL,
      action_id TEXT NOT NULL,
      category TEXT NOT NULL,
      exp_gained INTEGER NOT NULL,
      stat_delta_json TEXT NOT NULL,
      glimmer_skill_id TEXT,
      local_date TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS room_placements (
      id TEXT NOT NULL,
      room_id TEXT NOT NULL,
      furniture_id TEXT NOT NULL,
      grid_x INTEGER NOT NULL,
      grid_y INTEGER NOT NULL,
      rotation INTEGER NOT NULL DEFAULT 0,
      updated_by TEXT,
      updated_at TEXT,
      PRIMARY KEY (room_id, id)
    );
    CREATE TABLE IF NOT EXISTS room_zone_privacy (
      room_id TEXT NOT NULL,
      zone_id TEXT NOT NULL,
      is_public INTEGER NOT NULL,
      PRIMARY KEY (room_id, zone_id)
    );
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      type TEXT NOT NULL,
      description TEXT NOT NULL,
      progress_pct INTEGER NOT NULL,
      status TEXT NOT NULL,
      linked_room_id TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);

  const now = new Date().toISOString();
  const today = getLocalDateString();

  const userCount = (sqlite.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c;
  if (userCount === 0) {
    const starterUsers = [
      { id: 'zero', handle: 'zero', displayName: 'Zero（白山台屋主）', hasEink: 1, seed: 1, job: 'mage', lv: 3, exp: 260, str: 12, dex: 15, int: 17, rep: 28 },
      { id: 'mika', handle: 'mika', displayName: 'Mika（生活實驗室）', hasEink: 1, seed: 2, job: 'artisan', lv: 2, exp: 140, str: 11, dex: 16, int: 13, rep: 20 },
      { id: 'ken', handle: 'ken', displayName: 'Ken（遠端外部玩家）', hasEink: 0, seed: 3, job: 'apprentice', lv: 1, exp: 40, str: 11, dex: 10, int: 11, rep: 10 }
    ];
    for (const u of starterUsers) {
      const mult = u.hasEink ? data.config.deviceMultiplier : 1.0;
      sqlite.prepare('INSERT INTO users VALUES (?, ?, ?, ?, ?, ?, ?)').run(u.id, u.handle, u.displayName, u.hasEink, mult, u.seed, now);
      const maxHp = 100 + (u.lv - 1) * 10 + Math.max(0, u.str - 10) * 2;
      const maxMp = 60 + (u.lv - 1) * 5 + Math.max(0, u.int - 10) * 2;
      sqlite.prepare('INSERT INTO characters VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
        u.id, u.lv, u.exp, u.job, maxHp, maxHp, maxMp, maxMp, u.str, u.dex, u.int, u.rep, 'normal', 0, today, now
      );
      for (const job of data.jobs) {
        const unlocked = job.id === 'apprentice' || job.id === u.job ? 1 : 0;
        const star = unlocked ? (job.id === u.job ? 2 : 1) : 0;
        sqlite.prepare('INSERT INTO character_jobs VALUES (?, ?, ?, ?, ?)').run(u.id, job.id, star, star * 80, unlocked);
      }
    }
    sqlite.prepare('INSERT INTO character_skills VALUES (?, ?, ?, ?)').run('zero', 'skill-speed-notes', 1, now);
    sqlite.prepare('INSERT INTO character_skills VALUES (?, ?, ?, ?)').run('mika', 'skill-god-hand', 1, now);
  }

  const placeCount = (sqlite.prepare('SELECT COUNT(*) as c FROM room_placements').get() as { c: number }).c;
  if (placeCount === 0) {
    for (const room of data.rooms) {
      const initialPreset = room.presets[0];
      if (!initialPreset) continue;
      for (const p of initialPreset.placements) {
        sqlite.prepare('INSERT INTO room_placements VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
          p.id, room.id, p.furnitureId, p.gridX, p.gridY, p.rotation, 'system', now
        );
      }
      for (const z of room.zones) {
        sqlite.prepare('INSERT OR IGNORE INTO room_zone_privacy VALUES (?, ?, ?)').run(room.id, z.id, z.isPublic ? 1 : 0);
      }
    }
  }

  const projCount = (sqlite.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c;
  if (projCount === 0) {
    for (const p of data.projects) {
      sqlite.prepare('INSERT INTO projects VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
        p.id, p.title, p.type, p.description, p.progressPct, p.status, p.linkedRoomId, now
      );
    }
  }

  return {
    listUsers() {
      const rows = sqlite.prepare('SELECT * FROM users ORDER BY avatar_seed ASC').all() as Array<Record<string, unknown>>;
      return rows.map((r) => ({
        id: String(r.id),
        handle: String(r.handle),
        displayName: String(r.display_name),
        hasEinkDevice: Boolean(r.has_eink_device),
        expMultiplier: Number(r.exp_multiplier),
        avatarSeed: Number(r.avatar_seed)
      }));
    },

    getCharacterBundle(userId, targetDate = getLocalDateString()) {
      const uRow = sqlite.prepare('SELECT * FROM users WHERE id = ?').get(userId) as Record<string, unknown> | undefined;
      const cRow = sqlite.prepare('SELECT * FROM characters WHERE user_id = ?').get(userId) as Record<string, unknown> | undefined;
      if (!uRow || !cRow) return null;

      const user: UserRecord = {
        id: String(uRow.id),
        handle: String(uRow.handle),
        displayName: String(uRow.display_name),
        hasEinkDevice: Boolean(uRow.has_eink_device),
        expMultiplier: Number(uRow.exp_multiplier),
        avatarSeed: Number(uRow.avatar_seed)
      };

      const character: CharacterState = {
        userId: String(cRow.user_id),
        level: Number(cRow.level),
        totalExp: Number(cRow.total_exp),
        currentJobId: String(cRow.current_job_id),
        hp: Number(cRow.hp),
        maxHp: Number(cRow.max_hp),
        mp: Number(cRow.mp),
        maxMp: Number(cRow.max_mp),
        str: Number(cRow.str),
        dex: Number(cRow.dex),
        int: Number(cRow.int),
        rep: Number(cRow.rep),
        statusState: cRow.status_state === 'fatigued' ? 'fatigued' : 'normal',
        focusBuffCharges: Number(cRow.focus_buff_charges),
        lastResetDate: String(cRow.last_reset_date)
      };

      const jobRows = sqlite.prepare('SELECT * FROM character_jobs WHERE user_id = ?').all(userId) as Array<Record<string, unknown>>;
      const jobs: CharacterJobState[] = jobRows.map((j) => ({
        jobId: String(j.job_id),
        masteryStar: Number(j.mastery_star),
        jobExp: Number(j.job_exp),
        isUnlocked: Boolean(j.is_unlocked)
      }));

      const skillRows = sqlite.prepare('SELECT * FROM character_skills WHERE user_id = ? ORDER BY unlocked_at DESC').all(userId) as Array<Record<string, unknown>>;
      const skills: CharacterSkillState[] = skillRows.map((s) => ({
        skillId: String(s.skill_id),
        unlockedViaGlimmer: Boolean(s.unlocked_via_glimmer),
        unlockedAt: String(s.unlocked_at)
      }));

      const todayRows = sqlite.prepare(
        'SELECT category, COUNT(*) as c FROM activity_logs WHERE user_id = ? AND local_date = ? GROUP BY category'
      ).all(userId, targetDate) as Array<{ category: string; c: number }>;
      const todayCategoryCounts: Record<string, number> = {};
      for (const r of todayRows) todayCategoryCounts[r.category] = Number(r.c);

      const lifeRows = sqlite.prepare(
        'SELECT category, COUNT(*) as c FROM activity_logs WHERE user_id = ? GROUP BY category'
      ).all(userId) as Array<{ category: string; c: number }>;
      const lifetimeCategoryCounts: Partial<Record<ActionCategory, number>> = {};
      for (const r of lifeRows) lifetimeCategoryCounts[r.category as ActionCategory] = Number(r.c);

      const logRows = sqlite.prepare(
        'SELECT * FROM activity_logs WHERE user_id = ? ORDER BY id DESC LIMIT 12'
      ).all(userId) as Array<Record<string, unknown>>;
      const recentLogs: ActivityLogRecord[] = logRows.map((l) => ({
        id: Number(l.id),
        userId: String(l.user_id),
        sourceType: String(l.source_type),
        actionId: String(l.action_id),
        category: String(l.category),
        expGained: Number(l.exp_gained),
        statDelta: JSON.parse(String(l.stat_delta_json)) as Record<string, number>,
        glimmerSkillId: l.glimmer_skill_id ? String(l.glimmer_skill_id) : null,
        localDate: String(l.local_date),
        createdAt: String(l.created_at)
      }));

      return { user, character, jobs, skills, todayCategoryCounts, lifetimeCategoryCounts, recentLogs };
    },

    saveCharacterState(char, jobs, newSkill, log) {
      const ts = new Date().toISOString();
      sqlite.prepare(`
        UPDATE characters SET level=?, total_exp=?, current_job_id=?, hp=?, max_hp=?, mp=?, max_mp=?,
        str=?, dex=?, int=?, rep=?, status_state=?, focus_buff_charges=?, last_reset_date=?, updated_at=?
        WHERE user_id=?
      `).run(
        char.level, char.totalExp, char.currentJobId, char.hp, char.maxHp, char.mp, char.maxMp,
        char.str, char.dex, char.int, char.rep, char.statusState, char.focusBuffCharges, char.lastResetDate, ts, char.userId
      );
      for (const j of jobs) {
        sqlite.prepare('UPDATE character_jobs SET mastery_star=?, job_exp=?, is_unlocked=? WHERE user_id=? AND job_id=?')
          .run(j.masteryStar, j.jobExp, j.isUnlocked ? 1 : 0, char.userId, j.jobId);
      }
      if (newSkill) {
        sqlite.prepare('INSERT OR IGNORE INTO character_skills VALUES (?, ?, 1, ?)').run(char.userId, newSkill.skillId, newSkill.unlockedAt);
      }
      if (log) {
        sqlite.prepare(
          'INSERT INTO activity_logs (user_id, source_type, action_id, category, exp_gained, stat_delta_json, glimmer_skill_id, local_date, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).run(
          char.userId, log.sourceType, log.actionId, log.category, log.expGained,
          JSON.stringify(log.statDelta), log.glimmerSkillId, log.localDate, log.createdAt
        );
      }
    },

    switchCharacterJob(userId, jobId) {
      const row = sqlite.prepare('SELECT is_unlocked FROM character_jobs WHERE user_id=? AND job_id=?').get(userId, jobId) as { is_unlocked: number } | undefined;
      if (!row || !row.is_unlocked) return false;
      sqlite.prepare('UPDATE characters SET current_job_id=?, updated_at=? WHERE user_id=?').run(jobId, new Date().toISOString(), userId);
      return true;
    },

    getRoomsState() {
      const privRows = sqlite.prepare('SELECT * FROM room_zone_privacy').all() as Array<{ room_id: string; zone_id: string; is_public: number }>;
      const privMap = new Map<string, boolean>();
      for (const r of privRows) privMap.set(`${r.room_id}:${r.zone_id}`, Boolean(r.is_public));

      return data.rooms.map((room) => {
        const pRows = sqlite.prepare('SELECT * FROM room_placements WHERE room_id = ?').all(room.id) as Array<Record<string, unknown>>;
        const placements: RoomPlacement[] = pRows.map((p) => ({
          id: String(p.id),
          furnitureId: String(p.furniture_id),
          gridX: Number(p.grid_x),
          gridY: Number(p.grid_y),
          rotation: (Number(p.rotation) as 0 | 90 | 180 | 270) || 0
        }));
        const latest = pRows[0];
        return {
          ...room,
          zones: room.zones.map((z) => ({
            ...z,
            isPublic: privMap.get(`${room.id}:${z.id}`) ?? z.isPublic
          })),
          placements,
          updatedBy: latest?.updated_by ? String(latest.updated_by) : null,
          updatedAt: latest?.updated_at ? String(latest.updated_at) : null
        };
      });
    },

    saveRoomPlacements(roomId, placements, updatedBy) {
      const ts = new Date().toISOString();
      sqlite.prepare('DELETE FROM room_placements WHERE room_id = ?').run(roomId);
      for (const p of placements) {
        sqlite.prepare('INSERT INTO room_placements VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
          p.id, roomId, p.furnitureId, p.gridX, p.gridY, p.rotation, updatedBy, ts
        );
      }
    },

    setZonePrivacy(roomId, zoneId, isPublic) {
      sqlite.prepare('INSERT OR REPLACE INTO room_zone_privacy VALUES (?, ?, ?)').run(roomId, zoneId, isPublic ? 1 : 0);
    },

    getRoomPublishHistory(userId, localDate) {
      const row = sqlite.prepare(
        "SELECT MAX(created_at) as last_at, COUNT(*) as c FROM activity_logs WHERE user_id = ? AND action_id = 'room-publish' AND local_date = ?"
      ).get(userId, localDate) as { last_at: string | null; c: number };
      return { lastRewardedAt: row.last_at, dailyCount: Number(row.c) };
    },

    listProjects() {
      const rows = sqlite.prepare('SELECT * FROM projects').all() as Array<Record<string, unknown>>;
      return rows.map((p) => ({
        id: String(p.id),
        title: String(p.title),
        type: String(p.type),
        description: String(p.description),
        progressPct: Number(p.progress_pct),
        status: String(p.status),
        linkedRoomId: String(p.linked_room_id)
      }));
    },

    updateProjectProgress(id, progressPct, status) {
      const clamped = Math.max(0, Math.min(100, Math.round(progressPct)));
      const nextStatus = status ?? (clamped >= 100 ? 'completed' : clamped > 0 ? 'in_progress' : 'planning');
      const res = sqlite.prepare('UPDATE projects SET progress_pct=?, status=?, updated_at=? WHERE id=?')
        .run(clamped, nextStatus, new Date().toISOString(), id);
      if (res.changes === 0) return null;
      return this.listProjects().find((p) => p.id === id) ?? null;
    },

    close() {
      sqlite.close();
    }
  };
}
