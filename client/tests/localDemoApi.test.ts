import { describe, it, expect, beforeEach } from 'vitest';
import { createLocalDemoApi } from '../src/localDemoApi';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (k: string) => store.get(k) ?? null,
    key: (i: number) => Array.from(store.keys())[i] ?? null,
    removeItem: (k: string) => {
      store.delete(k);
    },
    setItem: (k: string, v: string) => {
      store.set(k, v);
    }
  };
}

describe('localDemoApi (static GitHub Pages adapter)', () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
  });

  it('serves seeded Hakusandai 1F/2F rooms, 3 residents, projects, and E-Ink card', async () => {
    const demo = createLocalDemoApi(storage);
    const { users } = await demo.getUsers();
    expect(users.map((u) => u.id)).toEqual(['zero', 'mika', 'ken']);

    const { rooms } = await demo.getRooms();
    expect(rooms.map((r) => r.id)).toEqual(['floor-1f', 'floor-2f']);

    const card = await demo.getEinkCard('zero');
    expect(card.width).toBe(296);
    expect(card.height).toBe(128);
  });

  it('runs real RPG focus + checkin + preset switching and persists to storage', async () => {
    const demo = createLocalDemoApi(storage, () => 0.05);
    await demo.activateFocus('zero');
    const res = await demo.checkin('zero', 'act-read-book');
    expect(res.multipliers.focus).toBe(1.5);
    expect(res.expGained).toBeGreaterThan(70);

    const preset = await demo.applyPreset('floor-1f', 'zero', 'sofa_bed');
    expect(preset.room.placements.some((p) => p.furnitureId === 'black-sofa-bed')).toBe(true);

    // Reloading from same storage preserves persisted state
    const reloaded = createLocalDemoApi(storage);
    const { rooms } = await reloaded.getRooms();
    expect(rooms[0].placements.some((p) => p.furnitureId === 'black-sofa-bed')).toBe(true);
  });
});
