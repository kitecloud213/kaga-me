import type { FurnitureDef, RoomPlacement, RoomState } from '../types';
import { getRotatedSize } from './gridHelpers';
import { SFC_PALETTE } from './palette';

export interface DrawRoomOptions {
  tileSize: number;
  showGrid?: boolean;
  showNfc?: boolean;
  hidePrivateFurniture?: boolean;
  pulseTick?: number;
}

function drawBaseTile(ctx: CanvasRenderingContext2D, ch: string, px: number, py: number, s: number, gx: number, gy: number) {
  if (ch === ' ') {
    ctx.fillStyle = SFC_PALETTE.bgVoid;
    ctx.fillRect(px, py, s, s);
    return;
  }
  if (ch === '#') {
    ctx.fillStyle = SFC_PALETTE.wallSide;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = SFC_PALETTE.wallTop;
    ctx.fillRect(px + 2, py + 2, s - 4, s - 6);
    ctx.fillStyle = SFC_PALETTE.wallBorder;
    ctx.fillRect(px, py + s - 2, s, 2);
    return;
  }
  if (ch === 'W') {
    ctx.fillStyle = SFC_PALETTE.windowFrame;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = SFC_PALETTE.windowGlass;
    ctx.fillRect(px + 3, py + 3, s - 6, s - 6);
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(px + 5, py + 5, Math.max(2, s / 4), Math.max(2, s / 6));
    return;
  }
  if (ch === ',') {
    ctx.fillStyle = (gx + gy) % 2 === 0 ? SFC_PALETTE.tileFloorA : SFC_PALETTE.tileFloorB;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(px, py, s, 1);
    return;
  }
  if (ch === 'S') {
    ctx.fillStyle = SFC_PALETTE.stairBase;
    ctx.fillRect(px, py, s, s);
    ctx.fillStyle = SFC_PALETTE.stairStep;
    for (let i = 0; i < s; i += 6) {
      ctx.fillRect(px + 1, py + i, s - 2, 2);
    }
    return;
  }
  // Wood plank floor ('.' or 'D')
  ctx.fillStyle = (gx + gy) % 2 === 0 ? SFC_PALETTE.woodFloorA : SFC_PALETTE.woodFloorB;
  ctx.fillRect(px, py, s, s);
  ctx.fillStyle = SFC_PALETTE.woodGrain;
  ctx.fillRect(px, py + Math.floor(s / 2), s, 1);
  if (ch === 'D') {
    ctx.fillStyle = SFC_PALETTE.doorWood;
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
    ctx.strokeStyle = SFC_PALETTE.doorTrim;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 3, py + 3, s - 6, s - 6);
  }
}

function drawFurniturePiece(
  ctx: CanvasRenderingContext2D,
  p: RoomPlacement,
  def: FurnitureDef,
  s: number
) {
  const { w, h } = getRotatedSize(def.w, def.h, p.rotation);
  const px = p.gridX * s;
  const py = p.gridY * s;
  const pw = w * s;
  const ph = h * s;

  // Drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
  ctx.fillRect(px + 3, py + 4, pw - 4, ph - 3);

  // Bespoke 16-bit silhouettes for signature Hakusandai pieces
  if (def.id === 'triangle-dining-table') {
    ctx.fillStyle = def.color;
    ctx.beginPath();
    ctx.moveTo(px + pw / 2, py + 3);
    ctx.lineTo(px + pw - 3, py + ph - 5);
    ctx.lineTo(px + 3, py + ph - 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = def.accent;
    ctx.lineWidth = 2;
    ctx.stroke();
    return;
  }

  if (def.id === 'camel-l-sofa') {
    ctx.fillStyle = def.color;
    ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
    ctx.fillStyle = def.accent;
    ctx.fillRect(px + 2, py + 2, pw - 4, Math.floor(s * 0.35));
    ctx.fillRect(px + pw - Math.floor(s * 0.45), py + 2, Math.floor(s * 0.42), ph - 4);
    ctx.strokeStyle = SFC_PALETTE.outline;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
    return;
  }

  if (def.id === 'double-bed' || def.id === 'single-bed-navy' || def.id === 'black-sofa-bed') {
    ctx.fillStyle = def.accent;
    ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
    ctx.fillStyle = def.color;
    ctx.fillRect(px + 4, py + 6, pw - 8, ph - 10);
    // Pillows
    ctx.fillStyle = '#f1f5f9';
    const pillowH = Math.max(5, Math.floor(s * 0.35));
    ctx.fillRect(px + 6, py + 6, pw - 12, pillowH);
    // Folded blanket
    ctx.fillStyle = def.id === 'black-sofa-bed' ? '#1e40af' : '#e2e8f0';
    ctx.fillRect(px + 5, py + ph - Math.floor(s * 0.7), pw - 10, Math.floor(s * 0.45));
    ctx.strokeStyle = SFC_PALETTE.outline;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
    return;
  }

  if (def.id === 'black-fridge-dyson') {
    ctx.fillStyle = '#18181b';
    ctx.fillRect(px + 2, py + 2, Math.floor(pw * 0.65), ph - 4);
    ctx.fillStyle = '#3f3f46';
    ctx.fillRect(px + 4, py + 4, Math.floor(pw * 0.65) - 4, 4);
    // Purple Dyson next to fridge
    ctx.fillStyle = '#7c3aed';
    ctx.fillRect(px + Math.floor(pw * 0.72), py + 3, Math.max(4, Math.floor(s * 0.28)), ph - 6);
    ctx.strokeStyle = SFC_PALETTE.outline;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 2, py + 2, Math.floor(pw * 0.65), ph - 4);
    return;
  }

  if (def.id === 'accordion-divider-open' || def.id === 'accordion-divider-closed') {
    ctx.fillStyle = def.color;
    if (def.id === 'accordion-divider-open') {
      ctx.fillRect(px + Math.floor(s * 0.35), py + 3, Math.floor(s * 0.3), ph - 6);
    } else {
      ctx.fillRect(px + 1, py + Math.floor(s * 0.3), pw - 2, Math.floor(s * 0.4));
      ctx.fillStyle = def.accent;
      for (let x = px + 3; x < px + pw - 3; x += 5) {
        ctx.fillRect(x, py + Math.floor(s * 0.3), 2, Math.floor(s * 0.4));
      }
    }
    return;
  }

  // Standard crisp pixel furniture box
  ctx.fillStyle = def.color;
  ctx.fillRect(px + 2, py + 2, pw - 4, ph - 4);
  ctx.fillStyle = def.accent;
  ctx.fillRect(px + 4, py + 4, pw - 8, Math.max(4, Math.floor(ph * 0.28)));
  ctx.strokeStyle = SFC_PALETTE.outline;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
}

export function drawFloorRoom(
  ctx: CanvasRenderingContext2D,
  room: RoomState,
  furnitureMap: Map<string, FurnitureDef>,
  options: DrawRoomOptions
) {
  const { tileSize: s, showGrid = false, showNfc = true, hidePrivateFurniture = true, pulseTick = 0 } = options;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < room.heightTiles; y += 1) {
    for (let x = 0; x < room.widthTiles; x += 1) {
      drawBaseTile(ctx, room.layout[y]?.[x] ?? ' ', x * s, y * s, s, x, y);
    }
  }

  for (const p of room.placements) {
    const def = furnitureMap.get(p.furnitureId);
    if (!def) continue;
    if (hidePrivateFurniture) {
      const inPrivate = room.zones.some(
        (z) => !z.isPublic && p.gridX >= z.x && p.gridX < z.x + z.w && p.gridY >= z.y && p.gridY < z.y + z.h
      );
      if (inPrivate) continue;
    }
    drawFurniturePiece(ctx, p, def, s);
  }

  // Zone labels & private fog mask
  for (const z of room.zones) {
    const zx = z.x * s;
    const zy = z.y * s;
    const zw = z.w * s;
    const zh = z.h * s;
    if (!z.isPublic && hidePrivateFurniture) {
      ctx.fillStyle = SFC_PALETTE.privateFog;
      ctx.fillRect(zx, zy, zw, zh);
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 2;
      ctx.strokeRect(zx + 2, zy + 2, zw - 4, zh - 4);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = 'bold 11px "PingFang TC", monospace';
      ctx.textAlign = 'center';
      ctx.fillText('🔒 私人空間（住客中）', zx + zw / 2, zy + zh / 2 + 4);
    } else {
      ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
      const labelW = Math.min(zw - 6, z.name.length * 10 + 14);
      ctx.fillRect(zx + 3, zy + 3, labelW, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 10px "PingFang TC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(z.name, zx + 7, zy + 14);
    }
  }

  // NFC points
  if (showNfc) {
    const pulse = 0.55 + 0.45 * Math.sin(pulseTick * 0.12);
    for (const pt of room.nfcPoints) {
      const cx = pt.x * s + s / 2;
      const cy = pt.y * s + s / 2;
      ctx.fillStyle = `rgba(250, 204, 21, ${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(cx, cy, Math.max(5, s * 0.24), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  if (showGrid) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= room.widthTiles; x += 1) {
      ctx.beginPath();
      ctx.moveTo(x * s, 0);
      ctx.lineTo(x * s, room.heightTiles * s);
      ctx.stroke();
    }
    for (let y = 0; y <= room.heightTiles; y += 1) {
      ctx.beginPath();
      ctx.moveTo(0, y * s);
      ctx.lineTo(room.widthTiles * s, y * s);
      ctx.stroke();
    }
  }
}
