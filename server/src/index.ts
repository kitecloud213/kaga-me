import http from 'node:http';
import path from 'node:path';
import { loadGameData } from './dataLoader';
import { createDatabase } from './db';
import { createWsHub } from './wsHub';
import { createApp } from './app';

const PORT = Number(process.env.PORT ?? 3001);
const data = loadGameData();
const dbPath = path.resolve(process.cwd(), 'data/kaga-me.sqlite');
const db = createDatabase(dbPath, data);
const wsHub = createWsHub();
const app = createApp({ db, data, wsHub });

const server = http.createServer(app);
wsHub.attach(server);

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[kaga-me] Server listening on http://127.0.0.1:${PORT} (WS /ws)`);
});
