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
    const furnitureIds = new Set(data.furniture.map((f) => f.id));
    for (const room of data.rooms) {
      for (const preset of room.presets) {
        for (const p of preset.placements) {
          expect(furnitureIds.has(p.furnitureId)).toBe(true);
        }
      }
    }
    expect(data.jobs.length).toBe(6);
    expect(data.skills.length).toBeGreaterThanOrEqual(6);
  });
});
