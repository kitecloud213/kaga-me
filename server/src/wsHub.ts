import type { Server } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';

export interface WsEvent {
  type: 'room:updated' | 'character:updated' | 'project:updated';
  payload: unknown;
  timestamp: string;
}

export interface WsHub {
  attach(server: Server): void;
  broadcast(type: WsEvent['type'], payload: unknown): void;
}

export function createWsHub(): WsHub {
  let wss: WebSocketServer | null = null;

  return {
    attach(server) {
      wss = new WebSocketServer({ server, path: '/ws' });
    },
    broadcast(type, payload) {
      if (!wss) return;
      const msg = JSON.stringify({
        type,
        payload,
        timestamp: new Date().toISOString()
      } satisfies WsEvent);
      for (const client of wss.clients) {
        if (client.readyState === WebSocket.OPEN) {
          client.send(msg);
        }
      }
    }
  };
}
