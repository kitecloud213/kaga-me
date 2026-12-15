import { describe, it, expect } from 'vitest';
import { buildCollisionGrid, canPlaceFurniture, getRotatedSize } from '../src/pixel/gridHelpers';
import type { FurnitureDef, RoomState } from '../src/types';

const mockRoom: RoomState = {
  id: 'floor-test',
  name: 'Test Floor',
  floor: '1F',
  widthTiles: 8,
  heightTiles: 6,
  layout: [
    '########',
    '#......#',
    '#......#',
    '#..D...#',
    '#......#',
    '########'
  ],
  zones: [
    { id: 'pub', name: 'Public', x: 1, y: 1, w: 3, h: 4, isPublic: true },
    { id: 'priv', name: 'Private', x: 4, y: 1, w: 3, h: 4, isPublic: false }
  ],
  nfcPoints: [],
  presets: [],
  placements: [{ id: 'p1', furnitureId: 'sofa', gridX: 1, gridY: 1, rotation: 0 }],
  updatedBy: null,
  updatedAt: null
};

const furnitureMap = new Map<string, FurnitureDef>([
  ['sofa', { id: 'sofa', name: 'Sofa', category: 'living', w: 3, h: 1, blocking: true, color: '#c97a40', accent: '#8f4e22' }],
  ['divider-open', { id: 'divider-open', name: 'Open Divider', category: 'partition', w: 1, h: 1, blocking: false, color: '#eee', accent: '#aaa' }]
]);

describe('gridHelpers', () => {
  it('swaps width and height on 90/270 degree rotation', () => {
    expect(getRotatedSize(3, 1, 0)).toEqual({ w: 3, h: 1 });
    expect(getRotatedSize(3, 1, 90)).toEqual({ w: 1, h: 3 });
    expect(getRotatedSize(3, 1, 270)).toEqual({ w: 1, h: 3 });
  });

  it('rejects wall, out-of-bounds rotated, overlapping, and private-zone placement', () => {
    const sofa = furnitureMap.get('sofa')!;
    expect(canPlaceFurniture(mockRoom, sofa, 0, 1, 0, furnitureMap).ok).toBe(false);
    expect(canPlaceFurniture(mockRoom, sofa, 2, 4, 90, furnitureMap).ok).toBe(false);
    expect(canPlaceFurniture(mockRoom, sofa, 1, 1, 0, furnitureMap).ok).toBe(false);
    expect(canPlaceFurniture(mockRoom, sofa, 4, 2, 0, furnitureMap, undefined, false).ok).toBe(false);
    expect(canPlaceFurniture(mockRoom, sofa, 1, 2, 0, furnitureMap).ok).toBe(true);
  });

  it('marks walls and blocking furniture impassable while keeping doors walkable', () => {
    const grid = buildCollisionGrid(mockRoom, furnitureMap);
    expect(grid[0][0]).toBe(true);
    expect(grid[1][1]).toBe(true);
    expect(grid[1][3]).toBe(true);
    expect(grid[3][3]).toBe(false);
    expect(grid[2][2]).toBe(false);
  });
});
