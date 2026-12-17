import { createLocalDemoApi } from './localDemoApi';
import type {
  CharacterBundleResponse,
  EinkCardPayload,
  FurnitureDef,
  ProjectRecord,
  RoomPlacement,
  RoomState,
  UserSummary
} from './types';

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init
  });
  const text = await res.text();
  let body: (T & { error?: string }) | null = null;
  if (text) {
    try {
      body = JSON.parse(text) as T & { error?: string };
    } catch {
      body = null;
    }
  }
  if (!res.ok) {
    throw new Error(body?.error ?? `HTTP ${res.status}: ${text || res.statusText}`);
  }
  return (body ?? {}) as T;
}

const IS_STATIC_DEMO = import.meta.env.VITE_STATIC_DEMO === 'true';

const remoteApi = {
  getUsers: () => fetchJson<{ users: UserSummary[] }>('/api/users'),
  getCharacter: (userId: string) => fetchJson<CharacterBundleResponse>(`/api/characters/${userId}`),
  activateFocus: (userId: string) =>
    fetchJson<{ character: CharacterBundleResponse['character'] }>(`/api/characters/${userId}/focus`, {
      method: 'POST'
    }),
  switchJob: (userId: string, jobId: string) =>
    fetchJson<{ ok: boolean }>(`/api/characters/${userId}/job`, {
      method: 'POST',
      body: JSON.stringify({ jobId })
    }),
  checkin: (userId: string, actionId: string, sourceType = 'nfc_tag') =>
    fetchJson<{
      expGained: number;
      statDelta: Record<string, number>;
      multipliers: Record<string, number>;
      leveledUp: boolean;
      previousLevel: number;
      newlyUnlockedJobs: string[];
      glimmerSkill: { id: string; name: string; description: string } | null;
      character: CharacterBundleResponse['character'];
    }>('/api/actions/checkin', {
      method: 'POST',
      body: JSON.stringify({ userId, actionId, sourceType })
    }),
  getRooms: () =>
    fetchJson<{
      propertyName: string;
      propertyAddress: string;
      rooms: RoomState[];
      furniture: FurnitureDef[];
    }>('/api/rooms'),
  saveRoomPlacements: (
    roomId: string,
    userId: string,
    placements: RoomPlacement[]
  ) =>
    fetchJson<{
      room: RoomState;
      reward: { eligible: boolean; reason?: string; dex: number; rep: number; exp: number };
    }>(`/api/rooms/${roomId}/placements`, {
      method: 'PUT',
      body: JSON.stringify({ userId, placements })
    }),
  applyPreset: (roomId: string, userId: string, presetId: string) =>
    fetchJson<{ room: RoomState; appliedPreset: string }>(`/api/rooms/${roomId}/preset`, {
      method: 'POST',
      body: JSON.stringify({ userId, presetId })
    }),
  setZonePrivacy: (roomId: string, zoneId: string, isPublic: boolean) =>
    fetchJson<{ room: RoomState }>(`/api/rooms/${roomId}/zones/${zoneId}/privacy`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublic })
    }),
  getProjects: () => fetchJson<{ projects: ProjectRecord[] }>('/api/projects'),
  updateProject: (id: string, progressPct: number) =>
    fetchJson<{ project: ProjectRecord }>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ progressPct })
    }),
  getEinkCard: (userId: string) => fetchJson<EinkCardPayload>(`/api/eink/${userId}/card`)
};

export const api = IS_STATIC_DEMO ? createLocalDemoApi() : remoteApi;

export function connectWs(onEvent: (evt: { type: string; payload: unknown }) => void): () => void {
  if (IS_STATIC_DEMO) {
    return () => {};
  }
  const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
  const ws = new WebSocket(`${proto}//${location.host}/ws`);
  ws.addEventListener('message', (e) => {
    try {
      const parsed = JSON.parse(String(e.data)) as { type: string; payload: unknown };
      onEvent(parsed);
    } catch {
      // ignore malformed messages
    }
  });
  return () => ws.close();
}
