import { describe, it, expect } from 'vitest';
import { PassThrough } from 'node:stream';
import { IncomingMessage, ServerResponse } from 'node:http';
import type { Express } from 'express';
import { loadGameData } from '../src/dataLoader';
import { createDatabase } from '../src/db';
import { createWsHub } from '../src/wsHub';
import { createApp } from '../src/app';

function invokeApp(
  app: Express,
  method: string,
  url: string,
  body?: unknown
): Promise<{ status: number; body: Record<string, any> }> {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new IncomingMessage(socket as never);
    req.method = method;
    req.url = url;
    req.headers = { host: 'localhost' };

    let payload = '';
    if (body !== undefined) {
      payload = JSON.stringify(body);
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(payload));
    }

    const res = new ServerResponse(req);
    const chunks: Buffer[] = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = ((chunk: unknown, ...args: unknown[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return (origWrite as (...a: unknown[]) => boolean)(chunk, ...args);
    }) as typeof res.write;

    res.end = ((chunk?: unknown, ...args: unknown[]) => {
      if (chunk && typeof chunk !== 'function') {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      const raw = Buffer.concat(chunks).toString('utf-8');
      const parsed = raw ? (JSON.parse(raw) as Record<string, any>) : {};
      resolve({ status: res.statusCode, body: parsed });
      return (origEnd as (...a: unknown[]) => ServerResponse)(chunk, ...args);
    }) as typeof res.end;

    app(req as never, res as never, (err?: unknown) => {
      if (err) reject(err);
    });

    if (payload) req.push(payload);
    req.push(null);
  });
}

function buildTestServer(rng = () => 0.99) {
  const data = loadGameData();
  const db = createDatabase(':memory:', data);
  const wsHub = createWsHub();
  const app = createApp({ db, data, wsHub, rng });
  return { app, db, data };
}

describe('kaga-me REST API', () => {
  it('returns users and full character state, and executes focus + checkin', async () => {
    const { app, db } = buildTestServer(() => 0.05);
    const usersRes = await invokeApp(app, 'GET', '/api/users');
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.users.length).toBe(3);

    const charRes = await invokeApp(app, 'GET', '/api/characters/zero');
    expect(charRes.status).toBe(200);
    expect(charRes.body.character.userId).toBe('zero');
    expect(charRes.body.dailyCapLimit).toBe(3);

    const focusRes = await invokeApp(app, 'POST', '/api/characters/zero/focus');
    expect(focusRes.status).toBe(200);
    expect(focusRes.body.character.focusBuffCharges).toBe(1);

    const checkinRes = await invokeApp(app, 'POST', '/api/actions/checkin', {
      userId: 'zero',
      actionId: 'act-read-book',
      sourceType: 'nfc_tag'
    });
    expect(checkinRes.status).toBe(200);
    expect(checkinRes.body.multipliers.focus).toBe(1.5);
    expect(checkinRes.body.multipliers.device).toBe(1.3);
    expect(checkinRes.body.expGained).toBeGreaterThan(70);
    expect(checkinRes.body.glimmerSkill?.id).toBe('skill-knowledge-torrent');
    db.close();
  });

  it('rejects wall, out-of-bounds rotated, and private-zone furniture placements with 400', async () => {
    const { app, db } = buildTestServer();

    const wallRes = await invokeApp(app, 'PUT', '/api/rooms/floor-1f/placements', {
      userId: 'zero',
      placements: [{ id: 'bad-1', furnitureId: 'leather-chair', gridX: 0, gridY: 0, rotation: 0 }]
    });
    expect(wallRes.status).toBe(400);

    const rotRes = await invokeApp(app, 'PUT', '/api/rooms/floor-1f/placements', {
      userId: 'zero',
      placements: [{ id: 'bad-2', furnitureId: 'camel-l-sofa', gridX: 3, gridY: 14, rotation: 90 }]
    });
    expect(rotRes.status).toBe(400);

    const privToggle = await invokeApp(app, 'PATCH', '/api/rooms/floor-2f/zones/room-2f-a/privacy', {
      isPublic: false
    });
    expect(privToggle.status).toBe(200);

    const privWrite = await invokeApp(app, 'PUT', '/api/rooms/floor-2f/placements', {
      userId: 'ken',
      placements: [{ id: 'bad-3', furnitureId: 'leather-chair', gridX: 16, gridY: 5, rotation: 0 }]
    });
    expect(privWrite.status).toBe(400);
    db.close();
  });

  it('grants room publish reward once, suppresses during cooldown, and switches presets cleanly', async () => {
    const { app, db } = buildTestServer();

    const first = await invokeApp(app, 'PUT', '/api/rooms/floor-1f/placements', {
      userId: 'zero',
      placements: [{ id: 'ok-1', furnitureId: 'leather-chair', gridX: 5, gridY: 8, rotation: 0 }]
    });
    expect(first.status).toBe(200);
    expect(first.body.reward.eligible).toBe(true);
    expect(first.body.reward.dex).toBe(2);
    expect(first.body.reward.rep).toBe(5);

    const second = await invokeApp(app, 'PUT', '/api/rooms/floor-1f/placements', {
      userId: 'zero',
      placements: [{ id: 'ok-1', furnitureId: 'leather-chair', gridX: 6, gridY: 8, rotation: 0 }]
    });
    expect(second.status).toBe(200);
    expect(second.body.reward.eligible).toBe(false);

    const preset = await invokeApp(app, 'POST', '/api/rooms/floor-1f/preset', {
      userId: 'zero',
      presetId: 'sofa_bed'
    });
    expect(preset.status).toBe(200);
    expect(preset.body.room.placements.some((p: { furnitureId: string }) => p.furnitureId === 'black-sofa-bed')).toBe(true);
    db.close();
  });

  it('updates Living Lab project progress and serves E-Ink 296x128 card payload', async () => {
    const { app, db } = buildTestServer();

    const proj = await invokeApp(app, 'PATCH', '/api/projects/proj-hakusandai-mvp', { progressPct: 80 });
    expect(proj.status).toBe(200);
    expect(proj.body.project.progressPct).toBe(80);

    const card = await invokeApp(app, 'GET', '/api/eink/zero/card');
    expect(card.status).toBe(200);
    expect(card.body.width).toBe(296);
    expect(card.body.height).toBe(128);
    expect(card.body.displayName).toContain('Zero');
    expect(card.body.hasEinkDevice).toBe(true);
    db.close();
  });
});
