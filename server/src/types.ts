export type ActionCategory = 'read' | 'workout' | 'craft' | 'work' | 'civic' | 'rest';
export type StatKey = 'str' | 'dex' | 'int' | 'rep';

export interface GameConfig {
  propertyName: string;
  propertyAddress: string;
  expBasePerLevel: number;
  expGrowthPerLevel: number;
  deviceMultiplier: number;
  fatigueMultiplier: number;
  focusBuffMultiplier: number;
  focusBuffMpCost: number;
  dailySoftCapCount: number;
  softCapMultiplier: number;
  dailyBaseHpRestore: number;
  glimmerChance: number;
  jobStarThresholds: number[];
  roomPublishReward: { dex: number; rep: number; exp: number };
  roomPublishCooldownMinutes: number;
  roomPublishMaxDailyRewards: number;
}

export interface RoomZone {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  isPublic: boolean;
}

export interface NfcPoint {
  id: string;
  label: string;
  x: number;
  y: number;
  actionId: string;
}

export interface RoomPlacement {
  id: string;
  furnitureId: string;
  gridX: number;
  gridY: number;
  rotation: 0 | 90 | 180 | 270;
}

export interface RoomPreset {
  id: string;
  name: string;
  placements: RoomPlacement[];
}

export interface RoomFloorDef {
  id: string;
  name: string;
  floor: string;
  widthTiles: number;
  heightTiles: number;
  layout: string[];
  zones: RoomZone[];
  nfcPoints: NfcPoint[];
  presets: RoomPreset[];
}

export interface FurnitureDef {
  id: string;
  name: string;
  category: string;
  w: number;
  h: number;
  blocking: boolean;
  color: string;
  accent: string;
}

export interface ActionDef {
  id: string;
  name: string;
  category: ActionCategory;
  sourceHint: string;
  baseExp: number;
  hpDelta: number;
  mpDelta: number;
  statDeltas: Partial<Record<StatKey, number>>;
  description: string;
}

export interface JobDef {
  id: string;
  name: string;
  title: string;
  color: string;
  passiveCategories: ActionCategory[];
  passiveBonus: number;
  passiveDescription: string;
  unlockRequirements: {
    stats: Partial<Record<StatKey, number>>;
    actionCounts: Partial<Record<ActionCategory, number>>;
  };
}

export interface SkillDef {
  id: string;
  name: string;
  category: ActionCategory;
  minStat?: { stat: StatKey; value: number };
  requiredJob?: string;
  description: string;
  expBonus: number;
}

export interface ProjectSeed {
  id: string;
  title: string;
  type: string;
  description: string;
  progressPct: number;
  status: string;
  linkedRoomId: string;
}

export interface GameData {
  config: GameConfig;
  rooms: RoomFloorDef[];
  furniture: FurnitureDef[];
  actions: ActionDef[];
  jobs: JobDef[];
  skills: SkillDef[];
  projects: ProjectSeed[];
}

export interface UserRecord {
  id: string;
  handle: string;
  displayName: string;
  hasEinkDevice: boolean;
  expMultiplier: number;
  avatarSeed: number;
}

export interface CharacterState {
  userId: string;
  level: number;
  totalExp: number;
  currentJobId: string;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  str: number;
  dex: number;
  int: number;
  rep: number;
  statusState: 'normal' | 'fatigued';
  focusBuffCharges: number;
  lastResetDate: string;
}

export interface CharacterJobState {
  jobId: string;
  masteryStar: number;
  jobExp: number;
  isUnlocked: boolean;
}

export interface CharacterSkillState {
  skillId: string;
  unlockedViaGlimmer: boolean;
  unlockedAt: string;
}

export interface ActivityLogRecord {
  id: number;
  userId: string;
  sourceType: string;
  actionId: string;
  category: string;
  expGained: number;
  statDelta: Record<string, number>;
  glimmerSkillId: string | null;
  localDate: string;
  createdAt: string;
}
