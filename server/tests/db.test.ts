import { describe, it, expect } from 'vitest';
import { loadGameData } from '../src/dataLoader';
import { createDatabase } from '../src/db';

const data = loadGameData();

describe('KagaDb (node:sqlite)', () => {
  it('seeds 3 starter residents, Hakusandai 1F/2F placements, and 3 projects', () => {
    const db = createDatabase(':memory:', data);
    const users = db.listUsers();
    expect(users.map((u) => u.id)).toEqual(['zero', 'mika', 'ken']);
    expect(users.find((u) => u.id === 'zero')?.hasEinkDevice).toBe(true);
    expect(users.find((u) => u.id === 'ken')?.hasEinkDevice).toBe(false);

    const rooms = db.getRoomsState();
    expect(rooms.length).toBe(2);
    expect(rooms[0].placements.length).toBeGreaterThan(10);
    expect(rooms[1].placements.length).toBeGreaterThan(10);

    const projects = db.listProjects();
    expect(projects.length).toBe(3);
    db.close();
  });

  it('persists placement updates and zone privacy toggles accurately', () => {
    const db = createDatabase(':memory:', data);
    db.setZonePrivacy('floor-2f', 'room-2f-a', false);
    const roomsAfterPrivacy = db.getRoomsState();
    const f2 = roomsAfterPrivacy.find((r) => r.id === 'floor-2f')!;
    expect(f2.zones.find((z) => z.id === 'room-2f-a')?.isPublic).toBe(false);

    db.saveRoomPlacements(
      'floor-1f',
      [{ id: 'custom-1', furnitureId: 'camel-l-sofa', gridX: 6, gridY: 12, rotation: 0 }],
      'zero'
    );
    const roomsAfterSave = db.getRoomsState();
    const f1 = roomsAfterSave.find((r) => r.id === 'floor-1f')!;
    expect(f1.placements).toEqual([
      { id: 'custom-1', furnitureId: 'camel-l-sofa', gridX: 6, gridY: 12, rotation: 0 }
    ]);
    db.close();
  });
});
