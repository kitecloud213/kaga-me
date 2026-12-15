import { describe, it, expect } from 'vitest';
import { loadGameData } from '../src/dataLoader';
import {
  activateFocusBuff,
  applyDailyReset,
  computeCheckinOutcome,
  evaluateRoomPublishReward
} from '../src/rpgEngine';
import type { CharacterJobState, CharacterState } from '../src/types';

const data = loadGameData();

function makeChar(overrides: Partial<CharacterState> = {}): CharacterState {
  return {
    userId: 'zero',
    level: 1,
    totalExp: 0,
    currentJobId: 'apprentice',
    hp: 100,
    maxHp: 100,
    mp: 60,
    maxMp: 60,
    str: 10,
    dex: 10,
    int: 10,
    rep: 10,
    statusState: 'normal',
    focusBuffCharges: 0,
    lastResetDate: '2026-12-15',
    ...overrides
  };
}

function makeJobs(): CharacterJobState[] {
  return data.jobs.map((j) => ({
    jobId: j.id,
    masteryStar: j.id === 'apprentice' ? 1 : 0,
    jobExp: 0,
    isUnlocked: j.id === 'apprentice'
  }));
}

describe('rpgEngine', () => {
  it('applies device (1.3x), focus buff (1.5x), job passive, and returns multiplier breakdown', () => {
    const activated = activateFocusBuff(makeChar(), data.config);
    expect(activated.ok).toBe(true);
    if (!activated.ok) return;
    expect(activated.nextChar.mp).toBe(40);
    expect(activated.nextChar.focusBuffCharges).toBe(1);

    const readAction = data.actions.find((a) => a.id === 'act-read-book')!;
    const out = computeCheckinOutcome({
      character: activated.nextChar,
      hasEinkDevice: true,
      action: readAction,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: { read: 0 },
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });

    expect(out.multipliers.device).toBe(1.3);
    expect(out.multipliers.focus).toBe(1.5);
    expect(out.multipliers.jobPassive).toBe(1.05);
    expect(out.multipliers.fatigue).toBe(1);
    expect(out.multipliers.softCap).toBe(1);
    expect(out.expGained).toBe(Math.round(40 * 1.3 * 1.5 * 1.05));
    expect(out.nextCharacter.focusBuffCharges).toBe(0);
    expect(out.nextCharacter.int).toBe(13);
  });

  it('clamps HP at 0, enters fatigued (0.8x EXP), and recovers to normal after rest', () => {
    const workout = data.actions.find((a) => a.id === 'act-workout')!;
    const rest = data.actions.find((a) => a.id === 'act-rest-meal')!;

    const drained = computeCheckinOutcome({
      character: makeChar({ hp: 10, level: 2, totalExp: 100 }),
      hasEinkDevice: false,
      action: workout,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: {},
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });

    expect(drained.nextCharacter.hp).toBe(0);
    expect(drained.nextCharacter.statusState).toBe('fatigued');

    const whileFatigued = computeCheckinOutcome({
      character: drained.nextCharacter,
      hasEinkDevice: false,
      action: workout,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 1,
      lifetimeCategoryCounts: { workout: 1 },
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });
    expect(whileFatigued.multipliers.fatigue).toBe(0.8);

    const recovered = computeCheckinOutcome({
      character: whileFatigued.nextCharacter,
      hasEinkDevice: false,
      action: rest,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: {},
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });
    expect(recovered.nextCharacter.hp).toBe(35);
    expect(recovered.nextCharacter.statusState).toBe('normal');
  });

  it('applies 0.25x soft cap after dailySoftCapCount within same category', () => {
    const readAction = data.actions.find((a) => a.id === 'act-read-book')!;
    const capped = computeCheckinOutcome({
      character: makeChar(),
      hasEinkDevice: false,
      action: readAction,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 3,
      lifetimeCategoryCounts: { read: 3 },
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });
    expect(capped.multipliers.softCap).toBe(0.25);
    expect(capped.expGained).toBe(Math.round(40 * 1.05 * 0.25));
  });

  it('refills MP and restores daily base HP on calendar date change', () => {
    const nextDay = applyDailyReset(
      makeChar({ hp: 10, mp: 15, statusState: 'fatigued', lastResetDate: '2026-12-15' }),
      '2026-12-16',
      data.config
    );
    expect(nextDay.mp).toBe(60);
    expect(nextDay.hp).toBe(45);
    expect(nextDay.statusState).toBe('normal');
    expect(nextDay.lastResetDate).toBe('2026-12-16');
  });

  it('unlocks DQ6 job on stat + action thresholds and increments job mastery star', () => {
    const workout = data.actions.find((a) => a.id === 'act-workout')!;
    const out = computeCheckinOutcome({
      character: makeChar({ str: 11 }),
      hasEinkDevice: true,
      action: workout,
      jobs: data.jobs,
      charJobs: makeJobs().map((j) => (j.jobId === 'apprentice' ? { ...j, jobExp: 70 } : j)),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: { workout: 1 },
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.99
    });
    expect(out.newlyUnlockedJobs).toContain('warrior');
    const apprentice = out.nextCharJobs.find((j) => j.jobId === 'apprentice')!;
    expect(apprentice.masteryStar).toBe(2);
  });

  it('triggers SaGa glimmer skill when rng < glimmerChance and skips owned skills', () => {
    const readAction = data.actions.find((a) => a.id === 'act-read-book')!;
    const first = computeCheckinOutcome({
      character: makeChar({ int: 10 }),
      hasEinkDevice: false,
      action: readAction,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: [],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: {},
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.05
    });
    expect(first.glimmerSkill?.id).toBe('skill-speed-notes');

    const second = computeCheckinOutcome({
      character: makeChar({ int: 10 }),
      hasEinkDevice: false,
      action: readAction,
      jobs: data.jobs,
      charJobs: makeJobs(),
      skills: data.skills,
      ownedSkillIds: ['skill-speed-notes'],
      todayCategoryCount: 0,
      lifetimeCategoryCounts: {},
      today: '2026-12-15',
      config: data.config,
      rng: () => 0.05
    });
    expect(second.glimmerSkill).toBeNull();
  });

  it('suppresses room publish reward during 10-min cooldown or after 3 daily rewards', () => {
    const ok = evaluateRoomPublishReward({
      lastRewardedAt: null,
      dailyRewardCount: 0,
      nowIso: '2026-12-15T12:00:00.000Z',
      config: data.config
    });
    expect(ok.eligible).toBe(true);
    expect(ok.dex).toBe(2);
    expect(ok.rep).toBe(5);

    const cooling = evaluateRoomPublishReward({
      lastRewardedAt: '2026-12-15T11:55:00.000Z',
      dailyRewardCount: 1,
      nowIso: '2026-12-15T12:00:00.000Z',
      config: data.config
    });
    expect(cooling.eligible).toBe(false);

    const maxed = evaluateRoomPublishReward({
      lastRewardedAt: '2026-12-15T09:00:00.000Z',
      dailyRewardCount: 3,
      nowIso: '2026-12-15T12:00:00.000Z',
      config: data.config
    });
    expect(maxed.eligible).toBe(false);
  });
});
