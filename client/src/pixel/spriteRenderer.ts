import type { Direction } from '../types';
import { JOB_COLORS, SFC_PALETTE } from './palette';

const HAIR_COLORS = ['#2b1e16', '#5c3a21', '#1e293b', '#8c4a27'];

export function drawPixelCharacter(
  ctx: CanvasRenderingContext2D,
  px: number,
  py: number,
  jobId: string,
  dir: Direction,
  frame: number,
  seed: number,
  name: string,
  bubble?: string
) {
  ctx.imageSmoothingEnabled = false;
  const colors = JOB_COLORS[jobId] ?? JOB_COLORS.apprentice;
  const hair = HAIR_COLORS[seed % HAIR_COLORS.length];
  const stepOffset = frame % 2 === 0 ? 0 : 1;
  const leftLegY = frame === 1 ? -1 : 0;
  const rightLegY = frame === 3 ? -1 : 0;

  // Ground shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(px + 4, py + 22, 16, 4);

  // Legs / boots (16-bit 3-head-tall chibi)
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(px + 7, py + 18 + leftLegY, 4, 5);
  ctx.fillRect(px + 13, py + 18 + rightLegY, 4, 5);

  // Tunic / torso
  ctx.fillStyle = SFC_PALETTE.outline;
  ctx.fillRect(px + 5, py + 11 - stepOffset, 14, 9);
  ctx.fillStyle = colors.tunic;
  ctx.fillRect(px + 6, py + 12 - stepOffset, 12, 7);
  ctx.fillStyle = colors.accent;
  ctx.fillRect(px + 10, py + 12 - stepOffset, 4, 7);

  // Head + face
  ctx.fillStyle = SFC_PALETTE.outline;
  ctx.fillRect(px + 5, py + 2 - stepOffset, 14, 10);
  ctx.fillStyle = '#fde0c2';
  ctx.fillRect(px + 6, py + 4 - stepOffset, 12, 7);

  // Hair / job hat
  ctx.fillStyle = jobId === 'mage' || jobId === 'sage' ? colors.hat : hair;
  ctx.fillRect(px + 6, py + 2 - stepOffset, 12, 4);
  if (jobId === 'mage' || jobId === 'sage') {
    ctx.fillRect(px + 4, py + 4 - stepOffset, 16, 2);
    ctx.fillRect(px + 9, py - stepOffset, 6, 3);
  }

  // Eyes (symmetrical 2px)
  if (dir !== 'up') {
    ctx.fillStyle = '#18181b';
    const eyeShift = dir === 'left' ? -1 : dir === 'right' ? 1 : 0;
    ctx.fillRect(px + 8 + eyeShift, py + 7 - stepOffset, 2, 2);
    ctx.fillRect(px + 14 + eyeShift, py + 7 - stepOffset, 2, 2);
  }

  // Name tag
  ctx.font = 'bold 10px "PingFang TC", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
  const tagW = Math.max(36, name.length * 8 + 10);
  ctx.fillRect(px + 12 - tagW / 2, py + 26, tagW, 13);
  ctx.fillStyle = '#f8fafc';
  ctx.fillText(name, px + 12, py + 36);

  // Optional Tomodachi-style speech bubble
  if (bubble) {
    const bw = Math.max(54, bubble.length * 10 + 14);
    const bx = px + 12 - bw / 2;
    const by = py - 22;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(bx, by, bw, 17);
    ctx.strokeStyle = '#18181b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(bx, by, bw, 17);
    ctx.fillStyle = '#18181b';
    ctx.font = '10px "PingFang TC", sans-serif';
    ctx.fillText(bubble, px + 12, by + 12);
  }
}
