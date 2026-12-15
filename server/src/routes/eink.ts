import { Router } from 'express';
import type { KagaDb } from '../db';
import type { GameData } from '../types';

export function createEinkRouter(deps: { db: KagaDb; data: GameData }): Router {
  const { db, data } = deps;
  const router = Router();

  router.get('/eink/:userId/card', (req, res) => {
    const bundle = db.getCharacterBundle(req.params.userId);
    if (!bundle) {
      res.status(404).json({ error: '找不到該角色' });
      return;
    }
    const activeJobDef = data.jobs.find((j) => j.id === bundle.character.currentJobId);
    const activeJobState = bundle.jobs.find((j) => j.jobId === bundle.character.currentJobId);
    const buffLabel =
      bundle.character.statusState === 'fatigued'
        ? '疲憊中 (0.8x)'
        : bundle.character.focusBuffCharges > 0
          ? `心流結界 ×${bundle.character.focusBuffCharges}`
          : '狀態良好';

    res.json({
      width: 296,
      height: 128,
      grayscaleLevels: 4,
      propertyTag: 'KAGA 白山台 8-112',
      userId: bundle.user.id,
      displayName: bundle.user.displayName,
      handle: bundle.user.handle.toUpperCase(),
      avatarSeed: bundle.user.avatarSeed,
      hasEinkDevice: bundle.user.hasEinkDevice,
      deviceBonusLabel: bundle.user.hasEinkDevice
        ? `● KAGA 公會卡加成 ${data.config.deviceMultiplier}x`
        : '○ 外部免費玩家 1.0x',
      level: bundle.character.level,
      jobId: bundle.character.currentJobId,
      jobName: activeJobDef?.name ?? '見習旅人',
      jobStar: activeJobState?.masteryStar ?? 1,
      hp: bundle.character.hp,
      maxHp: bundle.character.maxHp,
      mp: bundle.character.mp,
      maxMp: bundle.character.maxMp,
      str: bundle.character.str,
      dex: bundle.character.dex,
      int: bundle.character.int,
      rep: bundle.character.rep,
      buffLabel,
      skillCount: bundle.skills.length,
      syncedAt: new Date().toISOString()
    });
  });

  return router;
}
