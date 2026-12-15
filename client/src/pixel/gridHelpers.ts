import type { FurnitureDef, RoomState } from '../types';

export function getRotatedSize(w: number, h: number, rotation: number): { w: number; h: number } {
  if (rotation === 90 || rotation === 270) {
    return { w: h, h: w };
  }
  return { w, h };
}

export function buildCollisionGrid(
  room: RoomState,
  furnitureMap: Map<string, FurnitureDef>
): boolean[][] {
  const grid: boolean[][] = [];
  for (let y = 0; y < room.heightTiles; y += 1) {
    const row: boolean[] = [];
    for (let x = 0; x < room.widthTiles; x += 1) {
      const ch = room.layout[y]?.[x] ?? ' ';
      row.push(ch === '#' || ch === 'W' || ch === ' ');
    }
    grid.push(row);
  }

  for (const p of room.placements) {
    const def = furnitureMap.get(p.furnitureId);
    if (!def || !def.blocking) continue;
    const { w, h } = getRotatedSize(def.w, def.h, p.rotation);
    for (let dy = 0; dy < h; dy += 1) {
      for (let dx = 0; dx < w; dx += 1) {
        const ty = p.gridY + dy;
        const tx = p.gridX + dx;
        if (grid[ty] && tx >= 0 && tx < room.widthTiles) {
          grid[ty][tx] = true;
        }
      }
    }
  }
  return grid;
}

export function canPlaceFurniture(
  room: RoomState,
  item: FurnitureDef,
  gridX: number,
  gridY: number,
  rotation: number,
  furnitureMap: Map<string, FurnitureDef>,
  ignorePlacementId?: string,
  allowPrivate = true
): { ok: boolean; reason?: string } {
  const { w, h } = getRotatedSize(item.w, item.h, rotation);
  if (gridX < 0 || gridY < 0 || gridX + w > room.widthTiles || gridY + h > room.heightTiles) {
    return { ok: false, reason: '超出平面圖範圍' };
  }

  for (let dy = 0; dy < h; dy += 1) {
    for (let dx = 0; dx < w; dx += 1) {
      const tx = gridX + dx;
      const ty = gridY + dy;
      const ch = room.layout[ty]?.[tx];
      if (!ch || ch === '#' || ch === 'W' || ch === ' ') {
        return { ok: false, reason: '不可放置於牆面或室外' };
      }
      if (!allowPrivate) {
        const priv = room.zones.find(
          (z) => !z.isPublic && tx >= z.x && tx < z.x + z.w && ty >= z.y && ty < z.y + z.h
        );
        if (priv) {
          return { ok: false, reason: `${priv.name} 為私人隱私模式` };
        }
      }
      for (const existing of room.placements) {
        if (existing.id === ignorePlacementId) continue;
        const exDef = furnitureMap.get(existing.furnitureId);
        if (!exDef || !exDef.blocking || !item.blocking) continue;
        const exSize = getRotatedSize(exDef.w, exDef.h, existing.rotation);
        if (
          tx >= existing.gridX &&
          tx < existing.gridX + exSize.w &&
          ty >= existing.gridY &&
          ty < existing.gridY + exSize.h
        ) {
          return { ok: false, reason: `與「${exDef.name}」重疊` };
        }
      }
    }
  }
  return { ok: true };
}
