import http from 'node:http';
import path from 'node:path';
import express from 'express';
import { loadGameData } from './dataLoader';
import { createDatabase } from './db';
import { createWsHub } from './wsHub';
import { createApp } from './app';

async function start() {
  const PORT = Number(process.env.PORT ?? 5173);
  const data = loadGameData();
  const dbPath = path.resolve(process.cwd(), 'data/kaga-me.sqlite');
  const db = createDatabase(dbPath, data);
  const wsHub = createWsHub();
  const app = createApp({ db, data, wsHub });

  const server = http.createServer(app);
  wsHub.attach(server);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist/client');
    app.use(express.static(distDir));
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: { server } }
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '127.0.0.1', () => {
    console.log(`[kaga-me] Full-stack server listening on http://localhost:${PORT} (API /api, WS /ws)`);
  });
}

void start();
