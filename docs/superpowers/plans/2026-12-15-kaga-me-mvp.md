# kaga-me Phase 1 Web Host MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the runnable local full-stack `kaga-me` Phase 1 Web Host MVP with the real Hakusandai (`石川縣加賀市白山台 8-112`) 1F/2F 16-bit pixel maps, semi-automatic room editor, DQ6/SaGa-inspired RPG check-in engine, Living Lab project board, and `296×128` 4-grayscale E-Ink Guild Card simulator.

**Architecture:** Single-repo TypeScript workspace with a lightweight Express + `ws` + Node built-in `node:sqlite` backend (`server/`) and a Vite + native HTML5 Canvas SFC 16-bit pixel frontend (`client/`). All tunable balance numbers, floor-plan tile grids, furniture catalogs, actions, jobs, skills, and starter projects live in external `data/*.json` files so layout or balance edits never require code changes.

**Tech Stack:** Node.js v26 (`node:sqlite`), TypeScript, Express, `ws`, Vite, HTML5 Canvas 2D, Vitest, Supertest, `concurrently`.

**Spec:** `docs/superpowers/specs/2026-12-15-kaga-me-mvp-design.md`

## Global Constraints

- Brand & naming: `kaga-me` (`Kaga × Me × 鏡かがみ`); property address `石川縣加賀市白山台 8-112`.
- Real 2F room numbering: `2F 洋室 A` = right (`10.7帖`, L-shaped accordion divider), `2F 洋室 B` = top-left (`8帖`, single bed + grey sofa), `2F 洋室 C` = bottom-left (`10.7帖`, straight accordion divider + industrial square table).
- Strict modularity: single-responsibility files, **300-line soft cap per code file**; maintain `PROJECT_MAP.md` at repo root with static prefix + interface contracts + tail progress.
- Externalized config: zero hardcoded game balance values or floor-plan geometry in `.ts` files; all tunable parameters live in `data/*.json`.
- Crisp pixel rendering: `ctx.imageSmoothingEnabled = false` everywhere; integer scaling only.
- Non-punishing fatigue: `hp === 0` sets `status_state = 'fatigued'` (`0.8×` EXP multiplier); never deletes levels or progress.
- Local zero-cloud dev: single `npm run dev` boots backend + frontend using local SQLite (`data/kaga-me.sqlite`, gitignored).

## Review Focus

- **Private-zone write bypass**: Calling `PUT /api/rooms/:roomId/placements` with furniture placed on a wall tile, out of bounds, or overlapping a `isPublic: false` zone when not in owner-override must be rejected with HTTP 400 rather than silently corrupting the room grid (covered in Task 4).
- **Room publish reward farming**: Rapidly calling `PUT /api/rooms/:roomId/placements` or `POST /api/rooms/:roomId/preset` must not infinitely farm `DEX +2, REP +5`; cooldown (10 min) and daily reward limit (3/day) must suppress duplicate rewards while still saving the layout (covered in Tasks 2 & 4).
- **HP fatigue boundary & recovery**: Consecutive high-effort actions draining HP below 0 must clamp `hp` at `0`, flip `status_state` to `'fatigued'`, apply `0.8×` EXP on subsequent check-ins, and restore `'normal'` immediately when a rest action raises `hp > 0` (covered in Task 2).
- **Calendar-day reset & Daily Soft Cap isolation**: Crossing local date (`YYYY-MM-DD`) must refill MP to `max_mp`, restore daily base HP, and reset per-category soft cap counters without affecting other categories on the same day (covered in Task 2).
- **Invalid/rotated furniture collision & bounds**: Placing a multi-tile furniture item (`2×1`, `3×2`) rotated 90° near a room edge must validate rotated `(w, h)` bounds and collision properly in both client preview and server validation (covered in Tasks 4 & 5).

---

## File Structure Map

- `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts` — root scripts (`dev`, `build`, `test`) and toolchain config.
- `PROJECT_MAP.md`, `README.md`, `docs/GAME_DESIGN.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/HARDWARE_SPEC.md` — aligned documentation & module interface registry.
- `client/public/assets/hakusandai-exterior.png` — user-supplied Hakusandai exterior emblem illustration.
- `data/config.json`, `data/rooms.json`, `data/furniture.json`, `data/actions.json`, `data/jobs.json`, `data/skills.json`, `data/projects.json` — externalized game & floor-plan data.
- `server/src/types.ts` — shared backend domain types.
- `server/src/dataLoader.ts` — loads & validates `data/*.json`.
- `server/src/rpgEngine.ts` — pure RPG state transition & reward functions.
- `server/src/db.ts` — `node:sqlite` schema creation, idempotent seed, and query helpers.
- `server/src/wsHub.ts` — WebSocket broadcast hub (`room:updated`, `character:updated`, `project:updated`).
- `server/src/routes/characters.ts`, `rooms.ts`, `projects.ts`, `eink.ts` — REST route handlers.
- `server/src/app.ts`, `server/src/index.ts` — Express app factory (testable via Supertest) & HTTP+WS server boot.
- `client/index.html`, `client/src/styles/retro.css` — SFC 16-bit JRPG styling shell.
- `client/src/types.ts`, `client/src/api.ts` — typed API + WS client.
- `client/src/pixel/palette.ts`, `gridHelpers.ts`, `tileRenderer.ts`, `spriteRenderer.ts`, `einkRenderer.ts` — 16-bit Canvas & E-Ink renderers.
- `client/src/views/mapView.ts`, `roomEditorView.ts`, `characterView.ts`, `einkView.ts`, `projectsView.ts` — 5 main views.
- `client/src/main.ts` — app controller, tab bar, resident switcher, Kiosk toggle, WS listener.

---

### Task 1: Project Scaffolding, Real 白山台 `data/*.json`, Assets & Doc Alignment

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `PROJECT_MAP.md`
- Create: `client/public/assets/hakusandai-exterior.png` (copy from uploaded PNG)
- Create: `data/config.json`, `data/rooms.json`, `data/furniture.json`, `data/actions.json`, `data/jobs.json`, `data/skills.json`, `data/projects.json`
- Create: `server/src/types.ts`, `server/src/dataLoader.ts`
- Modify: `.gitignore`, `README.md`, `docs/GAME_DESIGN.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/HARDWARE_SPEC.md`
- Test: `server/tests/dataLoader.test.ts`

**Interfaces:**
- Produces:
  - `loadGameData(dataDir?: string): GameData` in `server/src/dataLoader.ts`
  - Shared types `GameConfig`, `RoomFloorDef`, `RoomZone`, `FurnitureDef`, `ActionDef`, `JobDef`, `SkillDef`, `ProjectSeed`, `GameData` in `server/src/types.ts`

- [ ] **Step 1: Initialize root toolchain & install dependencies**

Create `package.json` with scripts:
- `"dev": "concurrently \"tsx watch server/src/index.ts\" \"vite\""`
- `"build": "tsc --noEmit && vite build"`
- `"test": "vitest run"`
Add `data/kaga-me.sqlite*` and `node_modules/` and `dist/` to `.gitignore`. Copy `/Users/zero305/.gemini/antigravity/brain/bafbe0be-3160-4ecd-9e9c-973542a80aff/.user_uploaded/media_1797343963681_dfa17bc2.png` to `client/public/assets/hakusandai-exterior.png`. Run `npm install`.

- [ ] **Step 2: Author all 7 externalized `data/*.json` files**

Include exact Hakusandai (`石川縣加賀市白山台 8-112`) `22×16` connected tile grids in `data/rooms.json`:
- `floor-1f`: `1F LDK (21.6帖)` public, `1F 洋室 (10.7帖)` toggleable, `1F 玄關／門廳`, `1F 洗衣間／浴室／廁所`; presets `daily` (black sofa) & `sofa_bed` (unfolded sofa bed with blue blanket).
- `floor-2f`: `2F 洋室 A (右側 10.7帖)`, `2F 洋室 B (左上 8帖)`, `2F 洋室 C (左下 10.7帖)`, `2F 走廊吧台／淋浴／洗面／廁所`; presets `open` (accordion dividers folded) & `partitioned` (2F A L-divider & 2F C straight divider closed).
- `data/furniture.json`: ~24 photographed items (camel L-sofa, dark walnut lift table, big TV + oak console, router box + extinguisher, rounded-triangle dining table, curved black bench, leather dining chair, matte-black 3-door fridge + Dyson, white L-kitchen counter/stove/sink, Dreame robot dock + Sharp purifier, wooden double bed, wooden single bed, grey fabric sofa + ottoman, black leather sofa, unfolded sofa bed, white accordion divider segment, curved desk + grey swivel chair, compact white desk, industrial square table, 3-tier industrial shelf, 3-tier wood shelf, A-frame coat rack, full-length mirror, wall bar counter + 2 curved-wood stools, front-load washer, white vanity sink + rattan cart, shower/toilet fixtures).
- `data/config.json`: `expBasePerLevel: 100`, `expGrowthPerLevel: 40`, `deviceMultiplier: 1.3`, `fatigueMultiplier: 0.8`, `focusBuffMultiplier: 1.5`, `focusBuffMpCost: 20`, `dailySoftCapCount: 3`, `softCapMultiplier: 0.25`, `glimmerChance: 0.35`, `roomPublishReward: { dex: 2, rep: 5, exp: 20 }`, `roomPublishCooldownMinutes: 10`, `roomPublishMaxDailyRewards: 3`.
- `data/actions.json`, `data/jobs.json` (6 jobs: `apprentice`, `warrior`, `monk`, `artisan`, `mage`, `sage`), `data/skills.json` (8 glimmerable skills), `data/projects.json` (3 starter Living Lab / Hakusandai projects).

- [ ] **Step 3: Write the failing test `server/tests/dataLoader.test.ts`**

```ts
import { describe, it, expect } from 'vitest';
import { loadGameData } from '../src/dataLoader';

describe('loadGameData', () => {
  it('loads Hakusandai 1F and 2F grids with exact 22x16 dimensions and 2F A/B/C zones', () => {
    const data = loadGameData();
    expect(data.rooms.map((r) => r.id)).toEqual(['floor-1f', 'floor-2f']);
    for (const room of data.rooms) {
      expect(room.layout.length).toBe(room.heightTiles);
      expect(room.layout.every((row) => row.length === room.widthTiles)).toBe(true);
    }
    const f2 = data.rooms.find((r) => r.id === 'floor-2f')!;
    const zoneA = f2.zones.find((z) => z.id === 'room-2f-a')!;
    const zoneB = f2.zones.find((z) => z.id === 'room-2f-b')!;
    const zoneC = f2.zones.find((z) => z.id === 'room-2f-c')!;
    expect(zoneA.x).toBeGreaterThan(zoneB.x);
    expect(zoneC.y).toBeGreaterThan(zoneB.y);
  });

  it('references only valid furniture IDs inside room presets and valid categories in actions', () => {
    const data = loadGameData();
    const furnitureIds = new Set(data.furniture.map((f) => f.id));
    for (const room of data.rooms) {
      for (const preset of room.presets) {
        for (const p of preset.placements) {
          expect(furnitureIds.has(p.furnitureId)).toBe(true);
        }
      }
    }
    expect(data.jobs.length).toBe(6);
    expect(data.skills.length).toBeGreaterThanOrEqual(6);
  });
});
```

- [ ] **Step 4: Run test to verify it fails**

Run: `npx vitest run server/tests/dataLoader.test.ts`
Expected: FAIL (`Cannot find module '../src/dataLoader'`)

- [ ] **Step 5: Implement `server/src/types.ts` and `server/src/dataLoader.ts`**

`loadGameData(dataDir?: string): GameData` reads all 7 JSON files from `data/` and validates grid row widths match `widthTiles`.

- [ ] **Step 6: Run test to verify it passes**

Run: `npx vitest run server/tests/dataLoader.test.ts`
Expected: PASS

- [ ] **Step 7: Align `README.md`, `docs/*.md` to Dec 6 `kaga-me` spec & create `PROJECT_MAP.md`**

Update `README.md`, `docs/GAME_DESIGN.md`, `docs/SYSTEM_ARCHITECTURE.md`, `docs/HARDWARE_SPEC.md` (replacing old Nov 7 `加賀・芽` / `M5StickC` wording with `kaga-me` / `E-Ink 公會卡` / `DQ6×SaGa 16-bit` / `白山台 8-112` / `半自動點陣房間編輯器`). Create `PROJECT_MAP.md` with static prefix, file list, interface contracts, `data/*.json` registry, and progress tail.

- [ ] **Step 8: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts vitest.config.ts .gitignore PROJECT_MAP.md README.md docs/ data/ server/src/types.ts server/src/dataLoader.ts server/tests/dataLoader.test.ts client/public/assets/hakusandai-exterior.png
git commit -m "chore: scaffold kaga-me workspace, Hakusandai data files, and aligned docs"
```

---

### Task 2: Pure RPG Rules Engine (`server/src/rpgEngine.ts`)

**Files:**
- Create: `server/src/rpgEngine.ts`
- Test: `server/tests/rpgEngine.test.ts`

**Interfaces:**
- Consumes: `GameConfig`, `ActionDef`, `JobDef`, `SkillDef`, `CharacterState`, `CharacterJobState` from `server/src/types.ts`
- Produces:
  - `applyDailyReset(char: CharacterState, today: string, config: GameConfig): CharacterState`
  - `computeLevelProgress(totalExp: number, config: GameConfig): { level: number; currentLevelExp: number; nextLevelExp: number }`
  - `activateFocusBuff(char: CharacterState, config: GameConfig): { ok: true; nextChar: CharacterState } | { ok: false; error: string }`
  - `computeCheckinOutcome(input: CheckinInput): CheckinOutcome`
  - `evaluateRoomPublishReward(input: { lastRewardedAt: string | null; dailyRewardCount: number; nowIso: string; config: GameConfig }): { eligible: boolean; reason?: string; dex: number; rep: number; exp: number }`

- [ ] **Step 1: Write failing unit tests in `server/tests/rpgEngine.test.ts`**

Test cases (pinning all Review Focus RPG edge cases):
1. `applies device (1.3x), focus buff (1.5x), job passive, and returns transparent multiplier breakdown`
2. `clamps HP at 0, sets fatigued state (0.8x EXP), and recovers to normal when rest restores HP > 0`
3. `applies 0.25x soft cap after dailySoftCapCount within same category without affecting other categories`
4. `refills MP and base HP on calendar date change without resetting stats`
5. `unlocks DQ6 job when stat & action count thresholds are met and increments job mastery star`
6. `triggers SaGa glimmer skill deterministically when injected rng() < glimmerChance and skips already-owned skills`
7. `suppresses room publish reward within 10-minute cooldown or after 3 daily rewards`

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run server/tests/rpgEngine.test.ts`
Expected: FAIL (`Cannot find module '../src/rpgEngine'`)

- [ ] **Step 3: Implement `server/src/rpgEngine.ts`**

Keep every function pure and deterministic (`rng: () => number = Math.random` injectable for unit tests), <= 260 lines.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run server/tests/rpgEngine.test.ts`
Expected: PASS (all 7 tests green)

- [ ] **Step 5: Commit**

```bash
git add server/src/rpgEngine.ts server/tests/rpgEngine.test.ts
git commit -m "feat(rpg): add pure RPG engine with daily soft cap, fatigue, DQ6 jobs, and SaGa glimmer"
```

---

### Task 3: SQLite Database (`node:sqlite`), Seeding & WebSocket Hub

**Files:**
- Create: `server/src/db.ts`
- Create: `server/src/wsHub.ts`
- Test: `server/tests/db.test.ts`

**Interfaces:**
- Consumes: `GameData`, `CharacterState`, `RoomPlacement` from `server/src/types.ts`
- Produces:
  - `createDatabase(dbPath: string, data: GameData): KagaDb` (supports `':memory:'` for tests)
  - `KagaDb` methods: `listUsers()`, `getCharacterBundle(userId)`, `saveCharacterCheckin(...)`, `saveFocusBuff(...)`, `switchCharacterJob(...)`, `getRoomsState()`, `saveRoomPlacements(...)`, `setZonePrivacy(...)`, `listProjects()`, `updateProjectProgress(...)`, `getRoomPublishHistory(...)`, `close()`
  - `createWsHub(): WsHub` with `attach(server)`, `broadcast(event: WsEvent)`

- [ ] **Step 1: Write failing test `server/tests/db.test.ts`**

Test that `createDatabase(':memory:', loadGameData())`:
- Seeds 3 starter residents (`zero` with E-Ink, `mika` with E-Ink, `ken` without E-Ink), initial Hakusandai 1F & 2F placements from `daily`/`open` presets, and 3 Living Lab projects.
- Is idempotent when initialized twice against the same database file.
- Persists placement updates and zone privacy toggles accurately.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run server/tests/db.test.ts`
Expected: FAIL (`Cannot find module '../src/db'`)

- [ ] **Step 3: Implement `server/src/db.ts` and `server/src/wsHub.ts`**

Use Node built-in `DatabaseSync` from `node:sqlite`. Keep `db.ts` <= 280 lines and `wsHub.ts` <= 60 lines.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run server/tests/db.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server/src/db.ts server/src/wsHub.ts server/tests/db.test.ts
git commit -m "feat(server): add node:sqlite persistence layer, seed data, and WebSocket hub"
```

---

### Task 4: REST API Routes, Validation & Server Entry

**Files:**
- Create: `server/src/routes/characters.ts`
- Create: `server/src/routes/rooms.ts`
- Create: `server/src/routes/projects.ts`
- Create: `server/src/routes/eink.ts`
- Create: `server/src/app.ts`
- Create: `server/src/index.ts`
- Test: `server/tests/api.test.ts`

**Interfaces:**
- Consumes: `KagaDb`, `WsHub`, `GameData`, `rpgEngine`
- Produces:
  - `createApp(deps: { db: KagaDb; data: GameData; wsHub: WsHub; rng?: () => number }): Express` in `server/src/app.ts`
  - Endpoints:
    - `GET /api/health`
    - `GET /api/users`
    - `GET /api/characters/:userId`
    - `POST /api/actions/checkin`
    - `POST /api/characters/:userId/focus`
    - `POST /api/characters/:userId/job`
    - `GET /api/rooms`
    - `PUT /api/rooms/:roomId/placements`
    - `POST /api/rooms/:roomId/preset`
    - `PATCH /api/rooms/:roomId/zones/:zoneId/privacy`
    - `GET /api/projects`, `PATCH /api/projects/:id`
    - `GET /api/eink/:userId/card`

- [ ] **Step 1: Write failing API integration tests in `server/tests/api.test.ts`**

Using `supertest` against `createApp({ db: createDatabase(':memory:', data), data, wsHub })`:
1. `GET /api/users` returns 3 residents; `GET /api/characters/zero` returns full stats, jobs, skills, dailyCapRemaining.
2. `POST /api/actions/checkin` increments stats/EXP and returns multiplier breakdown; `POST /api/characters/zero/focus` deducts 20 MP and boosts next check-in by `1.5x`.
3. `PUT /api/rooms/floor-1f/placements` rejects wall placement, out-of-bounds rotated multi-tile placement, and private-zone placement (when `isPublic === false` and not `ownerOverride`) with HTTP 400.
4. `PUT /api/rooms/floor-1f/placements` grants `DEX +2, REP +5` on first valid publish, and suppresses duplicate reward on immediate second publish (cooldown); `POST /api/rooms/floor-1f/preset` switches `daily` → `sofa_bed` with zero duplicate publish reward.
5. `PATCH /api/projects/proj-hakusandai-mvp` updates `progressPct`; `GET /api/eink/zero/card` returns structured `296×128` card payload with job star, stats, HP/MP, active buff, and `deviceBonusLabel`.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run server/tests/api.test.ts`
Expected: FAIL (`Cannot find module '../src/app'`)

- [ ] **Step 3: Implement the 4 route modules, `app.ts`, and `index.ts`**

Each route file <= 160 lines. `rooms.ts` validates rotated `(w, h)` bounds (`rotation === 90 || 270` swaps `w` and `h`), wall tiles (`#`), and private zones cleanly. `index.ts` serves on `PORT ?? 3001` and attaches `wsHub` on `/ws`.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run server/tests/api.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add server/src/routes/ server/src/app.ts server/src/index.ts server/tests/api.test.ts
git commit -m "feat(api): add REST routes for characters, rooms, projects, and E-Ink card"
```

---

### Task 5: 16-bit Pixel Art Rendering Core & Grid Helpers (`client/src/pixel/*`)

**Files:**
- Create: `client/src/types.ts`
- Create: `client/src/pixel/palette.ts`
- Create: `client/src/pixel/gridHelpers.ts`
- Create: `client/src/pixel/tileRenderer.ts`
- Create: `client/src/pixel/spriteRenderer.ts`
- Create: `client/src/pixel/einkRenderer.ts`
- Test: `client/tests/gridHelpers.test.ts`

**Interfaces:**
- Produces:
  - `getRotatedSize(w: number, h: number, rotation: number): { w: number; h: number }`
  - `buildCollisionGrid(room: RoomState, furnitureMap: Map<string, FurnitureDef>): boolean[][]`
  - `canPlaceFurniture(room: RoomState, item: FurnitureDef, x: number, y: number, rotation: number, ignorePlacementId?: string, allowPrivate?: boolean): { ok: boolean; reason?: string }`
  - `drawFloorRoom(ctx: CanvasRenderingContext2D, room: RoomState, furnitureMap: Map<string, FurnitureDef>, options: DrawRoomOptions): void`
  - `drawPixelCharacter(ctx: CanvasRenderingContext2D, x: number, y: number, jobId: string, dir: Direction, frame: number, seed: number, name: string, bubble?: string): void`
  - `renderEinkGuildCard(canvas: HTMLCanvasElement, card: EinkCardPayload): void`

- [ ] **Step 1: Write failing tests in `client/tests/gridHelpers.test.ts`**

Test:
- `getRotatedSize(3, 1, 90)` returns `{ w: 1, h: 3 }`.
- `canPlaceFurniture` rejects wall tiles, out-of-bounds rotated furniture, overlapping blocking furniture, and private zones when `allowPrivate = false`.
- `buildCollisionGrid` marks walls (`#`) and blocking furniture as impassable while leaving doors (`D`), stairs (`S`), and non-blocking rugs/open dividers walkable for NPCs.

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run client/tests/gridHelpers.test.ts`
Expected: FAIL (`Cannot find module '../src/pixel/gridHelpers'`)

- [ ] **Step 3: Implement `client/src/types.ts` and `client/src/pixel/*.ts`**

Ensure crisp pixel rendering (`ctx.imageSmoothingEnabled = false`) and faithful 16-bit SFC rendering of Hakusandai's photographed furniture (camel L-sofa, rounded-triangle wood dining table, curved bench, matte-black 3-door fridge + purple Dyson, Dreame robot vacuum dock, unfolded blue-blanket sofa bed, white accordion dividers, 2F hallway bar counter + stools, big drum washer, rattan cart) plus DQ6/SaGa-inspired 3-head-tall characters and the `296×128` 4-grayscale E-Ink Guild Card canvas. Keep every file <= 280 lines.

- [ ] **Step 4: Run test to verify it passes**

Run: `npx vitest run client/tests/gridHelpers.test.ts`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add client/src/types.ts client/src/pixel/ client/tests/gridHelpers.test.ts
git commit -m "feat(pixel): add 16-bit Hakusandai tile/furniture, character sprite, and E-Ink renderers"
```

---

### Task 6: Frontend Views, Room Editor, NPC Wandering, Kiosk Mode & App Shell

**Files:**
- Create: `client/index.html`
- Create: `client/src/styles/retro.css`
- Create: `client/src/api.ts`
- Create: `client/src/views/mapView.ts`
- Create: `client/src/views/roomEditorView.ts`
- Create: `client/src/views/characterView.ts`
- Create: `client/src/views/einkView.ts`
- Create: `client/src/views/projectsView.ts`
- Create: `client/src/main.ts`

**Interfaces:**
- Consumes: Task 4 REST + WS endpoints, Task 5 pixel renderers & `gridHelpers`
- Produces: Complete browser UI served by Vite (`http://localhost:5173`, proxying `/api` and `/ws` to `http://localhost:3001`)

- [ ] **Step 1: Create `client/index.html`, `client/src/styles/retro.css`, and `client/src/api.ts`**

Classic SFC DQ6-inspired deep-indigo RPG window borders (`#141b41` / `#203070` with crisp double white pixel borders), responsive layout, Kiosk fullscreen CSS class, and typed API/WS wrapper.

- [ ] **Step 2: Implement the 5 views (`mapView.ts`, `roomEditorView.ts`, `characterView.ts`, `einkView.ts`, `projectsView.ts`)**

- `mapView.ts`: Hakusandai exterior emblem (`hakusandai-exterior.png` + `石川縣加賀市白山台 8-112`), `1F` / `2F` floor switcher, public/Kiosk fog overlay on `isPublic: false` zones, clickable NFC markers (jumping straight to check-in), and client-side offline NPC autonomous wandering + Tomodachi-style random speech bubbles!
- `roomEditorView.ts`: `1F` / `2F` selector, categorized furniture palette, hover footprint preview (green valid / red invalid), click-to-place, `R` key or button to rotate 90°, click existing item to remove, one-click Presets (`1F 日常沙發 / 沙發床`, `2F 拉門開放 / 獨立隔間`), zone Public/Private privacy toggles, and 「發布同步（+2 DEX, +5 REP）」 button.
- `characterView.ts`: 五維能力條 + REP, DQ6 job switcher with ★ mastery stars & unlock requirements, MP 《心流結界》 activation button, mock NFC/QR action cards with Daily Soft Cap counters, transparent EXP breakdown toast, and SaGa 💡 「閃き！」 skill glimmer celebration modal.
- `einkView.ts`: `296×128` 1× & 2× zoom E-Ink badge frame with realistic e-ink invert-flash refresh simulation and PNG download button.
- `projectsView.ts`: Living Lab / Hakusandai project cards with pixel progress bars and +/- 10% live update buttons.

- [ ] **Step 3: Implement `client/src/main.ts`**

Wire 5 tabs, top resident quick-switcher (`Zero` / `Mika` / `Ken`), Kiosk fullscreen toggle, and live WebSocket subscription so changes in one tab/window immediately update all open views.

- [ ] **Step 4: Run full test suite and production TypeScript + Vite build**

Run: `npm test && npm run build`
Expected: All tests PASS and `tsc --noEmit && vite build` exits 0 with zero errors.

- [ ] **Step 5: Commit**

```bash
git add client/index.html client/src/
git commit -m "feat(client): add 16-bit Hakusandai map, room editor, RPG panel, E-Ink preview, and projects UI"
```

---

### Task 7: End-to-End Live Verification, Browser Visual QA & `PROJECT_MAP.md` Sync

**Files:**
- Modify: `PROJECT_MAP.md` (update completed progress & next steps at file tail)

- [ ] **Step 1: Verify single-file line-count compliance (<= 300 lines soft cap)**

Run: `wc -l server/src/*.ts server/src/routes/*.ts client/src/*.ts client/src/pixel/*.ts client/src/views/*.ts`
Expected: Every code module is concise and cleanly modularized (split any file meaningfully over 300 lines).

- [ ] **Step 2: Boot `npm run dev` and visually verify all 5 tabs in live browser**

Launch dev server (`http://localhost:5173` + backend `3001`), inspect via browser subagent:
1. 1F & 2F Hakusandai pixel floor plans render crisply with wandering NPCs and exterior badge.
2. Room Editor toggles `1F 沙發床` / `2F 折疊拉門` presets and publishes custom placement with live feedback.
3. Character check-in triggers EXP breakdown, Focus Buff, and updates E-Ink `296×128` preview card.
4. Projects board updates progress bar cleanly; Kiosk mode renders fullscreen cleanly.

- [ ] **Step 3: Update `PROJECT_MAP.md` and final commit**

Update tail progress section of `PROJECT_MAP.md` and commit.

```bash
git add PROJECT_MAP.md
git commit -m "docs: update PROJECT_MAP.md after Phase 1 MVP verification"
```
