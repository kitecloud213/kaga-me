import fs from 'node:fs';
import path from 'node:path';
import type {
  ActionDef,
  FurnitureDef,
  GameConfig,
  GameData,
  JobDef,
  ProjectSeed,
  RoomFloorDef,
  SkillDef
} from './types';

function readJsonFile<T>(filePath: string): T {
  const raw = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(raw) as T;
}

export function loadGameData(dataDir = path.resolve(process.cwd(), 'data')): GameData {
  const config = readJsonFile<GameConfig>(path.join(dataDir, 'config.json'));
  const rooms = readJsonFile<RoomFloorDef[]>(path.join(dataDir, 'rooms.json'));
  const furniture = readJsonFile<FurnitureDef[]>(path.join(dataDir, 'furniture.json'));
  const actions = readJsonFile<ActionDef[]>(path.join(dataDir, 'actions.json'));
  const jobs = readJsonFile<JobDef[]>(path.join(dataDir, 'jobs.json'));
  const skills = readJsonFile<SkillDef[]>(path.join(dataDir, 'skills.json'));
  const projects = readJsonFile<ProjectSeed[]>(path.join(dataDir, 'projects.json'));

  const furnitureIds = new Set(furniture.map((f) => f.id));

  for (const room of rooms) {
    if (room.layout.length !== room.heightTiles) {
      throw new Error(`Room ${room.id} layout height mismatch`);
    }
    for (const row of room.layout) {
      if (row.length !== room.widthTiles) {
        throw new Error(`Room ${room.id} layout row width mismatch`);
      }
    }
    for (const preset of room.presets) {
      for (const p of preset.placements) {
        if (!furnitureIds.has(p.furnitureId)) {
          throw new Error(`Room ${room.id} preset ${preset.id} references unknown furniture ${p.furnitureId}`);
        }
      }
    }
  }

  return { config, rooms, furniture, actions, jobs, skills, projects };
}
