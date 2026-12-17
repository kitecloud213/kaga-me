import type {
  ApplyPresetRequest,
  ApplyPresetResponse,
  CharacterBundleResponse,
  CheckinRequest,
  CheckinResponse,
  EinkCardPayload,
  FocusResponse,
  ProjectResponse,
  ProjectsResponse,
  RoomPlacement,
  RoomResponse,
  RoomsResponse,
  SavePlacementsRequest,
  SavePlacementsResponse,
  SwitchJobRequest,
  SwitchJobResponse,
  UpdateProjectRequest,
  UsersResponse,
  ZonePrivacyRequest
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

export const api = {
  getUsers: () => fetchJson<UsersResponse>('/api/users'),
  getCharacter: (userId: string) => fetchJson<CharacterBundleResponse>(`/api/characters/${userId}`),
  activateFocus: (userId: string) =>
    fetchJson<FocusResponse>(`/api/characters/${userId}/focus`, { method: 'POST' }),
  switchJob: (userId: string, jobId: string) =>
    fetchJson<SwitchJobResponse>(`/api/characters/${userId}/job`, {
      method: 'POST',
      body: JSON.stringify({ jobId } satisfies SwitchJobRequest)
    }),
  checkin: (userId: string, actionId: string, sourceType = 'nfc_tag') =>
    fetchJson<CheckinResponse>('/api/actions/checkin', {
      method: 'POST',
      body: JSON.stringify({ userId, actionId, sourceType } satisfies CheckinRequest)
    }),
  getRooms: () => fetchJson<RoomsResponse>('/api/rooms'),
  saveRoomPlacements: (roomId: string, userId: string, placements: RoomPlacement[]) =>
    fetchJson<SavePlacementsResponse>(`/api/rooms/${roomId}/placements`, {
      method: 'PUT',
      body: JSON.stringify({ userId, placements } satisfies SavePlacementsRequest)
    }),
  applyPreset: (roomId: string, userId: string, presetId: string) =>
    fetchJson<ApplyPresetResponse>(`/api/rooms/${roomId}/preset`, {
      method: 'POST',
      body: JSON.stringify({ userId, presetId } satisfies ApplyPresetRequest)
    }),
  setZonePrivacy: (roomId: string, zoneId: string, isPublic: boolean) =>
    fetchJson<RoomResponse>(`/api/rooms/${roomId}/zones/${zoneId}/privacy`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublic } satisfies ZonePrivacyRequest)
    }),
  getProjects: () => fetchJson<ProjectsResponse>('/api/projects'),
  updateProject: (id: string, progressPct: number) =>
    fetchJson<ProjectResponse>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ progressPct } satisfies UpdateProjectRequest)
    }),
  getEinkCard: (userId: string) => fetchJson<EinkCardPayload>(`/api/eink/${userId}/card`)
};

export function connectWs(onEvent: (evt: { type: string; payload: unknown }) => void): () => void {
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
