import type { Direction, FurnitureDef, ProjectRecord, RoomState, UserSummary } from '../types';
import { buildCollisionGrid } from '../pixel/gridHelpers';
import { drawFloorRoom } from '../pixel/tileRenderer';
import { drawPixelCharacter } from '../pixel/spriteRenderer';

interface NpcWalker {
  user: UserSummary;
  gx: number;
  gy: number;
  dir: Direction;
  frame: number;
  bubble?: string;
  bubbleTicks: number;
}

const BUBBLES = [
  '今天讀了30頁！',
  '在餐桌討論專案中',
  '2F吧台很適合寫作',
  '剛做完重訓 HP-15',
  '幫白山台換沙發床',
  '加賀今天天氣真好'
];

export function mountMapView(
  container: HTMLElement,
  state: {
    rooms: RoomState[];
    furnitureMap: Map<string, FurnitureDef>;
    users: UserSummary[];
    projects: ProjectRecord[];
    activeFloorId: string;
    activeUserId: string;
    kioskMode: boolean;
    onSelectFloor: (floorId: string) => void;
    onTriggerNfc: (actionId: string, label: string) => void;
  }
): () => void {
  const room = state.rooms.find((r) => r.id === state.activeFloorId) ?? state.rooms[0];
  const tileSize = state.kioskMode ? 36 : 32;

  container.innerHTML = `
    <div class="grid-2">
      <div class="rpg-window">
        <div class="controls-row" style="justify-content:space-between;margin-bottom:10px;">
          <div>
            <strong>${room.name}</strong>
            <span class="pill" style="margin-left:8px;">22×16 實測格網</span>
          </div>
          <div class="controls-row">
            ${state.rooms
              .map(
                (r) =>
                  `<button class="rpg-btn ${r.id === room.id ? 'active' : ''}" data-floor="${r.id}">${r.floor} 平面圖</button>`
              )
              .join('')}
          </div>
        </div>
        <canvas id="map-canvas" class="pixel-canvas"></canvas>
        <div style="margin-top:8px;font-size:0.82rem;color:#cbd5e1;">
          🟡 黃色發光點為 <strong>NFC 實體互動標籤</strong>（點擊即可直接模擬打卡）｜離線居民會避開家具在公開空間自主漫步
        </div>
      </div>

      <div class="card-list">
        <div class="rpg-window">
          <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
            <img src="${import.meta.env.BASE_URL}assets/hakusandai-exterior.png" alt="白山台外觀" class="brand-emblem" style="width:68px;height:68px;" />
            <div>
              <div style="font-weight:800;color:#facc15;">白山台據點</div>
              <div style="font-size:0.8rem;color:#cbd5e1;">石川縣加賀市白山台 8-112</div>
              <div class="pill" style="margin-top:4px;">1F 73.98㎡ / 2F 60.37㎡</div>
            </div>
          </div>
          <div style="font-size:0.82rem;color:#cbd5e1;">
            目前樓層房間區：${room.zones.map((z) => `${z.name}${z.isPublic ? '' : '🔒'}`).join('、')}
          </div>
        </div>

        <div class="rpg-window">
          <div style="font-weight:800;margin-bottom:8px;color:#34d399;">📡 本樓層 NFC 互動點</div>
          <div class="card-list">
            ${room.nfcPoints
              .map(
                (pt) => `
              <button class="rpg-btn" data-nfc-action="${pt.actionId}" data-nfc-label="${pt.label}" style="text-align:left;">
                🟡 ${pt.label} <span style="font-size:0.75rem;color:#94a3b8;">(${pt.x}, ${pt.y})</span>
              </button>`
              )
              .join('')}
          </div>
        </div>

        <div class="rpg-window">
          <div style="font-weight:800;margin-bottom:8px;color:#facc15;">🏗️ 生活實驗室專案快覽</div>
          <div class="card-list">
            ${state.projects
              .map(
                (p) => `
              <div class="sub-card">
                <div style="display:flex;justify-content:space-between;font-size:0.84rem;">
                  <strong>${p.title}</strong><span>${p.progressPct}%</span>
                </div>
                <div class="stat-bar-wrap"><div class="stat-bar-fill exp-fill" style="width:${p.progressPct}%"></div></div>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>
    </div>
  `;

  container.querySelectorAll<HTMLButtonElement>('[data-floor]').forEach((btn) => {
    btn.onclick = () => state.onSelectFloor(btn.dataset.floor!);
  });
  container.querySelectorAll<HTMLButtonElement>('[data-nfc-action]').forEach((btn) => {
    btn.onclick = () => state.onTriggerNfc(btn.dataset.nfcAction!, btn.dataset.nfcLabel!);
  });

  const canvas = container.querySelector<HTMLCanvasElement>('#map-canvas')!;
  canvas.width = room.widthTiles * tileSize;
  canvas.height = room.heightTiles * tileSize;
  const ctx = canvas.getContext('2d')!;

  const collision = buildCollisionGrid(room, state.furnitureMap);
  const walkable: Array<{ x: number; y: number }> = [];
  for (let y = 1; y < room.heightTiles - 1; y += 1) {
    for (let x = 1; x < room.widthTiles - 1; x += 1) {
      if (collision[y]?.[x]) continue;
      const inPrivate = room.zones.some(
        (z) => !z.isPublic && x >= z.x && x < z.x + z.w && y >= z.y && y < z.y + z.h
      );
      if (!inPrivate) walkable.push({ x, y });
    }
  }

  const shownUsers = state.kioskMode
    ? state.users
    : state.users.filter((u) => u.id !== state.activeUserId);

  const walkers: NpcWalker[] = shownUsers.map((u, idx) => {
    const spot = walkable[(idx * 17 + 5) % Math.max(1, walkable.length)] ?? { x: 5, y: 8 };
    return {
      user: u,
      gx: spot.x,
      gy: spot.y,
      dir: 'down',
      frame: 0,
      bubble: idx === 0 ? BUBBLES[0] : undefined,
      bubbleTicks: 10
    };
  });

  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    const tx = Math.floor(((e.clientX - rect.left) / rect.width) * room.widthTiles);
    const ty = Math.floor(((e.clientY - rect.top) / rect.height) * room.heightTiles);
    const hit = room.nfcPoints.find((pt) => Math.abs(pt.x - tx) <= 1 && Math.abs(pt.y - ty) <= 1);
    if (hit) state.onTriggerNfc(hit.actionId, hit.label);
  };

  let tick = 0;
  const timer = window.setInterval(() => {
    tick += 1;
    if (tick % 8 === 0) {
      for (const w of walkers) {
        const dirs: Array<{ dx: number; dy: number; dir: Direction }> = [
          { dx: 0, dy: 1, dir: 'down' },
          { dx: 0, dy: -1, dir: 'up' },
          { dx: -1, dy: 0, dir: 'left' },
          { dx: 1, dy: 0, dir: 'right' }
        ];
        const pick = dirs[Math.floor(Math.random() * dirs.length)];
        const nx = w.gx + pick.dx;
        const ny = w.gy + pick.dy;
        const inPrivate = room.zones.some(
          (z) => !z.isPublic && nx >= z.x && nx < z.x + z.w && ny >= z.y && ny < z.y + z.h
        );
        if (!inPrivate && collision[ny] && collision[ny][nx] === false) {
          w.gx = nx;
          w.gy = ny;
          w.dir = pick.dir;
          w.frame = (w.frame + 1) % 4;
        }
        if (w.bubbleTicks > 0) {
          w.bubbleTicks -= 1;
          if (w.bubbleTicks === 0) w.bubble = undefined;
        } else if (Math.random() < 0.18) {
          w.bubble = BUBBLES[Math.floor(Math.random() * BUBBLES.length)];
          w.bubbleTicks = 8;
        }
      }
    }

    drawFloorRoom(ctx, room, state.furnitureMap, {
      tileSize,
      showGrid: false,
      showNfc: true,
      hidePrivateFurniture: true,
      pulseTick: tick
    });
    for (const w of walkers) {
      drawPixelCharacter(
        ctx,
        w.gx * tileSize + 4,
        w.gy * tileSize - 2,
        w.user.currentJobId,
        w.dir,
        w.frame,
        w.user.avatarSeed,
        w.user.handle,
        w.bubble
      );
    }
  }, 150);

  return () => window.clearInterval(timer);
}
