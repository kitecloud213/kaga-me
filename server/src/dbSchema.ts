import type { DatabaseSync } from 'node:sqlite';
import type { GameData } from './types';

export function initSchemaAndSeed(sqlite: DatabaseSync, data: GameData, today: string) {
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
}
