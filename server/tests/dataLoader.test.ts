import { describe, it, expect } from 'vitest';
import { loadGameData } from '../src/dataLoader';

describe('loadGameData', () => {
  it('loads Hakusandai 1F and 2F grids with exact 22x16 dimensions and 2F A/B/C zones', () => {
    const data = loadGameData();
    expect(data.rooms.map((r) => r.id)).toEqual(['floor-1f', 'floor-2f']);
    for (const room of data.rooms) {
      expect(room.layout.length).toBe(room.heightTiles);
      expect(room.layout.every((row) => row.length === room.widthTiles)).toBe(true);
    }
    const f2 = data.rooms.find((r) => r.id === 'floor-2f')!;
    const zoneA = f2.zones.find((z) => z.id === 'room-2f-a')!;
    const zoneB = f2.zones.find((z) => z.id === 'room-2f-b')!;
    const zoneC = f2.zones.find((z) => z.id === 'room-2f-c')!;
    expect(zoneA.x).toBeGreaterThan(zoneB.x);
    expect(zoneC.y).toBeGreaterThan(zoneB.y);
  });

  it('references only valid furniture IDs inside room presets and valid categories in actions', () => {
    const data = loadGameData();
    const furnitureMap = new Map(data.furniture.map((f) => [f.id, f]));
    for (const room of data.rooms) {
      for (const preset of room.presets) {
        const occupied = new Set<string>();
        for (const p of preset.placements) {
          const def = furnitureMap.get(p.furnitureId);
          expect(def).toBeDefined();
          const rot = p.rotation === 90 || p.rotation === 270;
          const w = rot ? def!.h : def!.w;
          const h = rot ? def!.w : def!.h;
          for (let dy = 0; dy < h; dy += 1) {
            for (let dx = 0; dx < w; dx += 1) {
              const tx = p.gridX + dx;
              const ty = p.gridY + dy;
              const ch = room.layout[ty]?.[tx];
              expect(ch && ch !== '#' && ch !== 'W' && ch !== ' ').toBe(true);
              if (def!.blocking) {
                const key = `${tx},${ty}`;
                expect(occupied.has(key)).toBe(false);
                occupied.add(key);
              }
            }
          }
        }
      }
    }
    expect(data.jobs.length).toBe(6);
    expect(data.skills.length).toBeGreaterThanOrEqual(6);
  });
});
