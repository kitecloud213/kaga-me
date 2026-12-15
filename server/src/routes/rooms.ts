import { Router } from 'express';
import { getLocalDateString, type KagaDb, type RoomRuntimeState } from '../db';
import { computeLevelProgress, evaluateRoomPublishReward } from '../rpgEngine';
import type { FurnitureDef, GameData, RoomPlacement } from '../types';
import type { WsHub } from '../wsHub';

function validatePlacements(
  room: RoomRuntimeState,
  placements: RoomPlacement[],
  furnitureMap: Map<string, FurnitureDef>,
  ownerOverride: boolean
): string | null {
  for (const p of placements) {
    const def = furnitureMap.get(p.furnitureId);
    if (!def) return `未知家具：${p.furnitureId}`;
    const rot = p.rotation === 90 || p.rotation === 270;
    const w = rot ? def.h : def.w;
    const h = rot ? def.w : def.h;

    if (p.gridX < 0 || p.gridY < 0 || p.gridX + w > room.widthTiles || p.gridY + h > room.heightTiles) {
      return `家具 ${def.name} 超出平面圖範圍`;
    }
    for (let dy = 0; dy < h; dy += 1) {
      for (let dx = 0; dx < w; dx += 1) {
        const tx = p.gridX + dx;
        const ty = p.gridY + dy;
        const ch = room.layout[ty]?.[tx];
        if (!ch || ch === '#' || ch === 'W' || ch === ' ') {
          return `家具 ${def.name} 不可放置於牆面或室外 (${tx}, ${ty})`;
        }
        if (!ownerOverride) {
          const privZone = room.zones.find(
            (z) => !z.isPublic && tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h
          );
          if (privZone) {
            return `區域「${privZone.name}」目前為私人隱私模式，不可放置家具`;
          }
        }
      }
    }
  }
  return null;
}

export function createRoomsRouter(deps: { db: KagaDb; data: GameData; wsHub: WsHub }): Router {
  const { db, data, wsHub } = deps;
  const router = Router();
  const furnitureMap = new Map(data.furniture.map((f) => [f.id, f]));

  router.get('/rooms', (_req, res) => {
    res.json({
      propertyName: data.config.propertyName,
      propertyAddress: data.config.propertyAddress,
      rooms: db.getRoomsState(),
      furniture: data.furniture
    });
  });

  router.put('/rooms/:roomId/placements', (req, res) => {
    const { userId = 'zero', placements, ownerOverride = false } = req.body as {
      userId?: string;
      placements?: RoomPlacement[];
      ownerOverride?: boolean;
    };
    if (!Array.isArray(placements)) {
      res.status(400).json({ error: '缺少 placements 陣列' });
      return;
    }
    const room = db.getRoomsState().find((r) => r.id === req.params.roomId);
    if (!room) {
      res.status(404).json({ error: '找不到該樓層' });
      return;
    }

    const err = validatePlacements(room, placements, furnitureMap, Boolean(ownerOverride));
    if (err) {
      res.status(400).json({ error: err });
      return;
    }

    db.saveRoomPlacements(room.id, placements, userId);

    const today = getLocalDateString();
    const nowIso = new Date().toISOString();
    const history = db.getRoomPublishHistory(userId, today);
    const reward = evaluateRoomPublishReward({
      lastRewardedAt: history.lastRewardedAt,
      dailyRewardCount: history.dailyCount,
      nowIso,
      config: data.config
    });

    if (reward.eligible) {
      const bundle = db.getCharacterBundle(userId, today);
      if (bundle) {
        const nextTotalExp = bundle.character.totalExp + reward.exp;
        const prog = computeLevelProgress(nextTotalExp, data.config);
        const nextChar = {
          ...bundle.character,
          level: prog.level,
          totalExp: nextTotalExp,
          dex: bundle.character.dex + reward.dex,
          rep: bundle.character.rep + reward.rep
        };
        db.saveCharacterState(nextChar, bundle.jobs, null, {
          sourceType: 'room_editor',
          actionId: 'room-publish',
          category: 'craft',
          expGained: reward.exp,
          statDelta: { dex: reward.dex, rep: reward.rep },
          glimmerSkillId: null,
          localDate: today,
          createdAt: nowIso
        });
        wsHub.broadcast('character:updated', { userId });
      }
    }

    const updatedRoom = db.getRoomsState().find((r) => r.id === room.id)!;
    wsHub.broadcast('room:updated', { roomId: room.id });
    res.json({ room: updatedRoom, reward });
  });

  router.post('/rooms/:roomId/preset', (req, res) => {
    const { userId = 'zero', presetId } = req.body as { userId?: string; presetId?: string };
    const room = db.getRoomsState().find((r) => r.id === req.params.roomId);
    if (!room) {
      res.status(404).json({ error: '找不到該樓層' });
      return;
    }
    const preset = room.presets.find((p) => p.id === presetId);
    if (!preset) {
      res.status(404).json({ error: '找不到該佈置模板' });
      return;
    }
    db.saveRoomPlacements(room.id, preset.placements, userId);
    const updatedRoom = db.getRoomsState().find((r) => r.id === room.id)!;
    wsHub.broadcast('room:updated', { roomId: room.id });
    res.json({ room: updatedRoom, appliedPreset: preset.name });
  });

  router.patch('/rooms/:roomId/zones/:zoneId/privacy', (req, res) => {
    const { isPublic } = req.body as { isPublic?: boolean };
    if (typeof isPublic !== 'boolean') {
      res.status(400).json({ error: '缺少 isPublic 布林值' });
      return;
    }
    const room = db.getRoomsState().find((r) => r.id === req.params.roomId);
    if (!room || !room.zones.some((z) => z.id === req.params.zoneId)) {
      res.status(404).json({ error: '找不到樓層或房間區域' });
      return;
    }
    db.setZonePrivacy(room.id, req.params.zoneId, isPublic);
    const updatedRoom = db.getRoomsState().find((r) => r.id === room.id)!;
    wsHub.broadcast('room:updated', { roomId: room.id });
    res.json({ room: updatedRoom });
  });

  return router;
}
