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

  const furnitureMap = new Map(furniture.map((f) => [f.id, f]));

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
      const occupied = new Set<string>();
      for (const p of preset.placements) {
        const def = furnitureMap.get(p.furnitureId);
        if (!def) {
          throw new Error(`Room ${room.id} preset ${preset.id} references unknown furniture ${p.furnitureId}`);
        }
        const rot = p.rotation === 90 || p.rotation === 270;
        const w = rot ? def.h : def.w;
        const h = rot ? def.w : def.h;
        for (let dy = 0; dy < h; dy += 1) {
          for (let dx = 0; dx < w; dx += 1) {
            const tx = p.gridX + dx;
            const ty = p.gridY + dy;
            const ch = room.layout[ty]?.[tx];
            if (!ch || ch === '#' || ch === 'W' || ch === ' ') {
              throw new Error(`Room ${room.id} preset ${preset.id} places ${p.furnitureId} on invalid tile (${tx},${ty})`);
            }
            if (def.blocking) {
              const key = `${tx},${ty}`;
              if (occupied.has(key)) {
                throw new Error(`Room ${room.id} preset ${preset.id} overlaps blocking furniture at (${tx},${ty})`);
              }
              occupied.add(key);
            }
          }
        }
      }
    }
  }

  return { config, rooms, furniture, actions, jobs, skills, projects };
}
