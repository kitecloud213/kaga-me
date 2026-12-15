export type Direction = 'down' | 'up' | 'left' | 'right';

export interface UserSummary {
  id: string;
  handle: string;
  displayName: string;
  hasEinkDevice: boolean;
  expMultiplier: number;
  avatarSeed: number;
  level: number;
  currentJobId: string;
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

export interface RoomState {
  id: string;
  name: string;
  floor: string;
  widthTiles: number;
  heightTiles: number;
  layout: string[];
  zones: RoomZone[];
  nfcPoints: NfcPoint[];
  presets: RoomPreset[];
  placements: RoomPlacement[];
  updatedBy: string | null;
  updatedAt: string | null;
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
  category: string;
  sourceHint: string;
  baseExp: number;
  hpDelta: number;
  mpDelta: number;
  statDeltas: Record<string, number>;
  description: string;
}

export interface JobDef {
  id: string;
  name: string;
  title: string;
  color: string;
  passiveCategories: string[];
  passiveBonus: number;
  passiveDescription: string;
  unlockRequirements: {
    stats: Record<string, number>;
    actionCounts: Record<string, number>;
  };
}

export interface SkillDef {
  id: string;
  name: string;
  category: string;
  description: string;
  expBonus: number;
}

export interface CharacterData {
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

export interface CharacterBundleResponse {
  user: UserSummary;
  character: CharacterData;
  levelProgress: { level: number; currentLevelExp: number; nextLevelExp: number };
  jobs: Array<{ jobId: string; masteryStar: number; jobExp: number; isUnlocked: boolean }>;
  skills: Array<{ skillId: string; unlockedViaGlimmer: boolean; unlockedAt: string }>;
  todayCategoryCounts: Record<string, number>;
  dailyCapLimit: number;
  recentLogs: Array<{
    id: number;
    actionId: string;
    category: string;
    expGained: number;
    statDelta: Record<string, number>;
    glimmerSkillId: string | null;
    createdAt: string;
  }>;
  catalogs: {
    actions: ActionDef[];
    jobs: JobDef[];
    skills: SkillDef[];
    config: {
      focusBuffMpCost: number;
      focusBuffMultiplier: number;
      deviceMultiplier: number;
      propertyName: string;
      propertyAddress: string;
    };
  };
}

export interface ProjectRecord {
  id: string;
  title: string;
  type: string;
  description: string;
  progressPct: number;
  status: string;
  linkedRoomId: string;
}

export interface EinkCardPayload {
  width: number;
  height: number;
  grayscaleLevels: number;
  propertyTag: string;
  userId: string;
  displayName: string;
  handle: string;
  avatarSeed: number;
  hasEinkDevice: boolean;
  deviceBonusLabel: string;
  level: number;
  jobId: string;
  jobName: string;
  jobStar: number;
  hp: number;
  maxHp: number;
  mp: number;
  maxMp: number;
  str: number;
  dex: number;
  int: number;
  rep: number;
  buffLabel: string;
  skillCount: number;
  syncedAt: string;
}
