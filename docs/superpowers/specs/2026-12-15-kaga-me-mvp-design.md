# 《kaga-me》Phase 1 Web 主機 MVP 設計規格書

> **日期**：2026-12-15  
> **規模判定**：專案級（Full Design Doc）  
> **狀態**：待使用者確認（確認後即進入實作計畫 `writing-plans`）

---

## 1. 企劃意圖與背景（Intent & Why）

`kaga-me`（Kaga × Me × 日文「鏡 かがみ」）旨在把加賀生活圈的日常行動（閱讀、運動、手作輸出、工作、空間維護與生活實驗室專案）轉化為一座 **SFC 時代 16-bit 風格（致敬 DQ6／SaGa）的現實連動 RPG 城鎮**。

Phase 1 的核心目標是先用 **Web 主機 MVP ＋ E-Ink 冒險者公會卡模擬預覽** 跑通完整最小閉環：
1. 讓團隊與加賀參與者**不用等硬體量產**，立即能在瀏覽器與據點螢幕實際操作、試玩與展示。
2. 同步把既有儲存庫中的舊版文件（11/7 的 `README.md` 與 `docs/*.md`）對齊為 12/6 定案的最新 `kaga-me` 規格，並建立 `PROJECT_MAP.md`。
3. 預先定好標準 REST／WebSocket API 與 `296×128` E-Ink 點陣圖輸出介面，未來 ESP32-S3 電子紙公會卡到位時可直接對接、無需重寫後端。

---

## 2. 目標、非目標與反目標

### Goals（Phase 1 必須達成）
* **文件與架構對齊**：以 12/6 定案的三份企劃文件（`kaga-me_01_遊戲企劃書_GDD.pdf`、`kaga-me_02_對外合作與地方創生提案書.pdf`、`kaga-me_03_技術硬體美術協作規格書.pdf`）為權威全貌藍本，更新 `README.md` 與 `docs/*.md`（呈現完整多期願景，消除 11/7 舊版衝突），並建立 `PROJECT_MAP.md`。Phase 1 實作範圍與細節一律以**本設計規格書**為準。
* **一鍵本機全端啟動**：單一指令啟動前端（Vite + TypeScript）與後端（Node.js + SQLite + WebSocket），無需任何外部雲端帳號或金鑰。
* **資料驅動的 16-bit 樓層平面地圖**：以 `data/rooms.json` 定義**依樓層連通的格網平面圖**（如 `1F`、`2F`，單層內含多個具名房間區、牆面、門洞、地板區與 NFC 互動點）；**可隨時換入使用者即將提供的真實房子平面圖，完全不需改動引擎程式碼**。
* **半自動點陣房間編輯器**：支援拖曳放置、旋轉、移除家具（來自 `data/furniture.json`）與場地預設模板切換（如日常辦公／週末工作坊），發布後透過 WebSocket 即時推播給所有開啟中的畫面與據點 Kiosk 模式，並給予操作者 `DEX` 與 `REP` 獎勵（含防洗分冷卻機制）。
* **核心 RPG 成長與模擬打卡**：支援五維能力（`HP` / `MP` / `STR` / `DEX` / `INT`）＋ 聲望（`REP`）、等級經驗曲線、每日防刷分軟上限（Daily Cap）、模擬 NFC/QR 行動打卡、MP 主動技《心流結界》、DQ6 職業轉職與 SaGa 式「閃燈泡（閃き！）」技能領悟通知。
* **離線角色漫步（NPC 化）**：在點陣樓層地圖中，未操作或離線的角色會由前端依據即時同步的家具碰撞格（Collision）自動跨房間門洞漫步與停留。
* **生活實驗室專案進度看板**：顯示與更新據點專案內容與進度條（`data/projects.json` + SQLite 狀態）。
* **E-Ink 公會卡即時模擬預覽**：由後端提供結構化公會卡渲染資料（`GET /api/eink/:userId/card`），前端 Canvas 依 `296×128 px` 黑白四灰階規格精準渲染（含名稱、等級、職業、像素角色／剪影、血條魔條、五維數值、Buff 與最後同步時間）並支援下載 4 灰階 PNG 預覽圖；待 Phase 2 確定實際採購的 EPD 面板控制晶片後，再依該面板掃描序加上二進位點陣封包端點。

### Non-Goals（明確延後至 Phase 2–3）
* 實體 ESP32-S3 / NFC 開發板韌體燒錄與硬體通訊除錯（Phase 1 僅提供 API 契約與模擬打卡介面）。
* 雲端部署、正式 OAuth 登入系統、外觀課金金流商店。
* 遠端組隊 Boss 戰與即時／非同步 PK 戰鬥系統（Phase 2）。
* 手機藍牙（BLE）計步、GPS 定位與條碼／ISBN 掃描（Phase 2–3）。
* 橫濱市財政儀表板式公共預算與公民提案系統（Phase 3）。

### Anti-Goals（即使能動也視為失敗）
* **禁止巨型單檔**：嚴格遵守模組化規則，所有程式碼單檔控制在 300 行以內、單一職責拆檔。
* **禁止寫死平衡與空間數值**：經驗值倍率、Daily Cap、升級曲線、房間格網與家具規格一律外置於 `data/*.json`。
* **禁止模糊像素縮放**：所有 16-bit Canvas 渲染強制 `imageSmoothingEnabled = false` 與整數倍縮放。
* **禁止懲罰性死亡機制**：HP 歸零只進入「疲憊狀態」（經驗倍率 0.8×），絕不扣等級或刪除進度。

---

## 3. 技術方案比較與選定（Approaches）

| 方案 | 內容概要 | 取捨 | 結論 |
| :--- | :--- | :--- | :--- |
| **方案 A（已選定）** | **Vite + TypeScript 前端 ＋ 輕量 Node.js + SQLite 單機後端（REST + WebSocket）** | 本機零外網依賴、一行指令啟動、支援據點大螢幕即時同步，且日後 ESP32 硬體可直接串接同一套 API；遠端對外公開時再行部署。 | **使用者選定** |
| 方案 B | 純前端 SPA（Vite + TS + `localStorage`） | 免後端、部署最容易，但資料不互通、無法同步據點大螢幕，日後接硬體需重寫後端。 | 捨棄 |
| 方案 C | Next.js + Supabase 雲端全端 | 原生多人在線，但初期需設定外部帳號、金鑰與權限規則，且據點離線無法運作。 | 捨棄 |

---

## 4. 系統架構與模組規劃

### 4.1 專案目錄結構（Agent 提案，遵守模組化規則）

```text
kaga-me/
├── PROJECT_MAP.md                 # 靜態前綴＋模組接口契約＋開發進度
├── README.md                      # 對齊新版 kaga-me 規格
├── package.json                   # 根腳本：一鍵 dev / test / build
├── data/                          # 外置設定與數值（皆可不改程式直接微調）
│   ├── config.json                # 升級曲線、Daily Cap、HP/MP 倍率、閃燈泡機率
│   ├── rooms.json                 # 房屋平面格網（牆/門/地板/預設家具，待換真實平面圖）
│   ├── furniture.json             # 家具目錄（尺寸 W×H、碰撞旗標、像素繪製定義）
│   ├── actions.json               # 模擬 NFC/QR 行動清單與屬性獎勵定義
│   ├── jobs.json                  # 初始職業、條件與被動加成（DQ6 風格）
│   ├── skills.json                # 可閃燈泡領悟的基礎技能表（SaGa 風格）
│   └── projects.json              # 初始生活實驗室／工作坊專案清單
├── server/
│   └── src/
│       ├── index.ts               # HTTP + WebSocket 伺服器入口
│       ├── db.ts                  # SQLite 連線、建表與種子資料初始化
│       ├── dataLoader.ts          # 載入與驗證 data/*.json
│       ├── rpgEngine.ts           # 純函式：經驗計算、Daily Cap、升級、閃燈泡判定
│       ├── routes/
│       │   ├── characters.ts      # 玩家切換、角色狀態、打卡 API
│       │   ├── rooms.ts           # 房間查詢、家具發布、預設模板切換 API
│       │   ├── projects.ts        # 專案查詢與進度更新 API
│       │   └── eink.ts            # E-Ink 296×128 公會卡資料與點陣輸出 API
│       └── wsHub.ts               # WebSocket 廣播（room/character/project 更新）
└── client/
    ├── index.html
    └── src/
        ├── main.ts                # 入口、頁籤切換、Kiosk 模式與 WS 訂閱
        ├── api.ts                 # 後端 API 封裝與型別契約
        ├── pixel/
        │   ├── palette.ts         # SFC 16-bit 色盤與 E-Ink 4 灰階色盤
        │   ├── tileRenderer.ts    # 16×16 房間牆壁、地板、家具像素繪製
        │   ├── spriteRenderer.ts  # 16×24 角色精靈圖與 4 方向漫步動畫
        │   └── einkRenderer.ts    # 296×128 E-Ink 冒險者公會卡 Canvas 渲染器
        ├── views/
        │   ├── mapView.ts         # 16-bit 城鎮／房間檢視＋離線 NPC 尋路漫步
        │   ├── roomEditorView.ts  # 半自動點陣房間編輯器（拖曳/旋轉/模板/發布）
        │   ├── characterView.ts   # 五維數值、職業、技能、模擬 NFC 打卡面板
        │   ├── einkView.ts        # E-Ink 公會卡預覽、手動刷新與點陣下載
        │   └── projectsView.ts    # 生活實驗室／工作坊進度看板
        └── styles/
            └── retro.css          # SFC 16-bit JRPG 視窗風格（經典深藍白框）
```

### 4.2 白山台真實平面圖資料格式與隱私規則（依實測圖面與照片定案）

*(Agent 設計決策：以「樓層（Floor）為連通格網、內部劃分多個房間區（Zones）」建模，而非孤立房間，讓 NPC 能真實穿過門洞走動，且同時相容 1F / 2F 切換。)*

`data/rooms.json` 依實際提供的 **白山台據點（石川縣加賀市白山台 8-112）1F / 2F 平面圖（`10,162 mm × 7,280 mm`，以日本建築 `910 mm` 模數拆成 `22 × 16` 格網，每格約 `455 mm`）** 與外觀插畫建構：
* **1F（`floor-1f`）**：
  * `1F LDK（21.6 帖，公開）`：焦糖橘棕 L 型沙發、深胡桃木 X 腳升降茶几、大電視與長木電視櫃、白身木蓋 Buffalo 路由器線盒與紅色滅火器、天花板投影布幕、圓弧三角形原木餐桌＋4 張黑皮單椅＋1 張弧形黑皮長凳、Dreame 掃拖機器人集塵座＋Sharp 清淨機、白色 L 型廚具（三口黑面瓦斯爐）與**霧面黑三門冰箱（旁靠紫色 Dyson 吸塵器）**。
  * `1F 洋室（10.7 帖，可切換公開／私人）`：原木雙人床、弧邊淺木書桌與灰布五爪旋轉椅、深棕床頭櫃、**黑皮沙發（支援 Preset 切換：沙發 ↔ 沙發床）**、白鐵框木茶几、全身立鏡、A 字衣帽架、復古白色腳踏垃圾桶。
  * `1F 洗衣間／浴室／廁所`：淺灰石紋地板、白色滾筒洗脫烘衣機、白色雙門洗手台、白色矮收納櫃、條紋洗衣籃、折疊門淋浴浴室與廁所。
  * `1F 玄關／門廳＋樓梯`：先依平面圖建標準配置（已排程 12/25 11:00 補照後更新細節）。
* **2F（`floor-2f`，依實際營運編號）**：
  * `2F 洋室 A（右側 10.7 帖，可切換公開／私人）`：雙原木單人床、**L 型白色折疊拉門（支援 Preset 切換：開放 ↔ 隔間）**、兩張書桌椅、木三層架、A 字衣帽架、空氣清淨機。
  * `2F 洋室 B（左上 8 帖，可切換公開／私人）`：原木單人床、白色摺疊書桌椅、A 字衣帽架、灰色布沙發（含側凳）。
  * `2F 洋室 C（左下 10.7 帖，可切換公開／私人）`：雙原木單人床、雙頭立燈、**白色折疊拉門（支援 Preset 切換：開放 ↔ 隔間）**、工業風深木方桌與木背黑皮椅、復古木紋三層鐵木架、白色除濕清淨機。
  * `2F 走廊／淋浴間／洗面／廁所`：樓梯口半牆**壁掛原木吧台桌＋2 張曲木灰布高腳凳（2F 閱讀／寫作 NFC 打卡角）**、折疊門淋浴間、白色雙門洗面櫃＋藤編三層推車與廁所。
* **隱私遮罩與一鍵切換規則**：
  * 每個房間區支援 `isPublic` 狀態（例如客廳／走廊預設公開，客房在有住客時可於編輯器一鍵切為「住客隱私遮罩模式」，Kiosk 與公開地圖即顯示霧面「私人空間（使用中）」且隱藏家具細節；屋主編輯視角仍可維護擺設）。
* **欄位結構**：`id`, `name`, `floor`, `layout`（字元矩陣：`#` 牆壁、`.` 木地板、`,` 衛浴／玄關地磚、`D` 門洞、`W` 窗戶、`S` 樓梯）, `zones`, `nfcPoints`, `presets`（含沙發床切換與折疊拉門開合範本）。

### 4.3 Phase 1 RPG 數值與狀態規則（Agent 設計決策，數值全外置於 `data/*.json`）

1. **HP / MP 與疲憊狀態生命週期**：
   * 每個行動在 `actions.json` 可設定 `hpDelta` 與 `mpDelta`：高消耗行動（重訓、深度手作、長時間工作）消耗少量 HP（如 `-10`）；休息／飲食／散步打卡回復 HP（如 `+30`）與 MP（如 `+20`）。跨日（依本地日期 `YYYY-MM-DD`）自動補滿每日 MP 並回復基礎 HP。
   * **疲憊機制**：當 `hp === 0` 時 `status_state` 切換為 `'fatigued'`，經驗倍率降為 `0.8×`；一旦透過休息類打卡讓 `hp > 0` 即自動恢復 `'normal'`。
   * **MP 主動技（Phase 1 可直接體驗）**：玩家可消耗 `20 MP` 啟動 **《心流結界》**（`focus_buff_charges +1`），讓下一次行動獲得 `1.5×` 經驗加成。
2. **每日軟上限（Daily Soft Cap）與防洗分**：
   * 以 `(user_id, category, local_date)` 為統計維度（如每個分類每日軟上限 3 次或 120 基礎經驗）。
   * 超過軟上限後不歸零，而是乘以遞減倍率（預設 `0.25×`，可於 `config.json` 調整）。
   * **房間編輯器獎勵防洗分**：發布新家具擺設可獲 `DEX +2, REP +5`，但設有每房冷卻時間（預設 10 分鐘）與每日最多計獎 3 次；套用預設模板（Preset）不重複發放發布獎勵。
3. **倍率公式（API 透明回傳明細）**：
   * `finalExp = round(baseExp × deviceMultiplier × fatigueMultiplier × focusMultiplier × jobPassiveMultiplier × capMultiplier)`
   * `has_eink_device = true` 時 `deviceMultiplier = 1.3`，否則 `1.0`；所有倍率皆由 `data/config.json` 與 `data/jobs.json` 讀取。
4. **DQ6 職業解鎖與熟練度**：
   * 所有角色從 `apprentice`（見習旅人）開始；每次打卡自動檢查 `jobs.json` 中的能力門檻（如 `str >= 15`）與對應分類打卡次數，達標即自動解鎖該職業並可自由切換。
   * 每次打卡同時為當前職業累積 `job_exp`，達門檻提升 `mastery_star`（`★1～★8`）。
5. **SaGa 閃燈泡（Glimmer）判定**：
   * 每次打卡後，從 `skills.json` 篩選出尚未領悟、符合該次行動 `category`（及選填 `minStat` / `requiredJob`）的候選技能，依 `config.json` 的 `glimmerChance` 進行判定；若觸發則寫入 `character_skills` 並在前端跳出「💡 閃き！」演出。
6. **離線 NPC 漫步策略**：
   * Phase 1 採**前端本機模擬**（無需後端 Tick 迴圈與額外 WS 連線狀態）：非當前操作中的角色即視為離線 NPC，前端依據即時同步的 `layout` 與 `room_placements` 碰撞格讓 NPC 在公開區域間自主尋路漫步；Kiosk 模式則顯示所有角色自由漫步。

### 4.4 資料庫 Schema（SQLite）

延續技術規格書的核心表結構，精簡為 Phase 1 MVP 所需：
* `users (id, handle, display_name, has_eink_device, exp_multiplier, avatar_seed, created_at)`
* `characters (user_id, level, total_exp, current_job_id, hp, max_hp, mp, max_mp, str, dex, int, rep, status_state, focus_buff_charges, last_reset_date, updated_at)`
* `character_jobs (user_id, job_id, mastery_star, job_exp, is_unlocked)`
* `character_skills (user_id, skill_id, unlocked_via_glimmer, unlocked_at)`
* `activity_logs (id, user_id, source_type, action_id, category, exp_gained, stat_delta_json, glimmer_skill_id, local_date, created_at)`
* `room_placements (id, room_id, furniture_id, grid_x, grid_y, rotation, updated_by, updated_at)`
* `projects (id, title, type, description, progress_pct, status, linked_room_id, updated_at)`

*(Agent 預設決策：Phase 1 採用「免密碼角色快速切換選單＋內建 3 位示範加賀住民」以加速現場展示與多人測試，同時保留 `users` 表供後續接正式登入。)*

### 4.5 核心 API 與即時推播契約

* **角色與行動**：
  * `GET /api/users` — 取得所有測試角色清單
  * `GET /api/characters/:userId` — 取得角色完整狀態（能力值、職業、已領悟技能、今日各分類 Daily Cap 餘額、近期紀錄）
  * `POST /api/actions/checkin` — 執行模擬 NFC/QR 打卡（`{ userId, actionId, sourceType, note? }`），回傳倍率明細、能力變化、是否升級、是否解鎖新職業、是否觸發 SaGa 閃燈泡技能
  * `POST /api/characters/:userId/focus` — 消耗 `20 MP` 啟動《心流結界》經驗加倍 Buff
  * `POST /api/characters/:userId/job` — 切換已解鎖職業
* **房間與半自動編輯器**：
  * `GET /api/rooms` — 取得所有樓層底圖、公開／私人區域、互動點、家具目錄與目前擺設
  * `PUT /api/rooms/:roomId/placements` — 發布新家具擺設（`{ userId, placements[] }`），驗證不在私人區與牆壁上後寫入 SQLite，冷卻外發放操作者 `DEX +2, REP +5` 並透過 WebSocket 廣播 `room:updated`
  * `POST /api/rooms/:roomId/preset` — 一鍵套用預設場地模板並廣播（不重複給發布獎勵）
* **專案看板與 E-Ink 輸出**：
  * `GET /api/projects`、`PATCH /api/projects/:id` — 查詢與更新生活實驗室專案進度，廣播 `project:updated`
  * `GET /api/eink/:userId/card` — 回傳 `296×128` E-Ink 公會卡結構化渲染 JSON（前端 Canvas 繪製與下載 4 灰階 PNG；未來依實機 EPD 型號再補二進位封包端點）
* **WebSocket (`/ws`)**：推送 `room:updated`、`character:updated`、`project:updated` 三種事件，支援據點大螢幕 **Kiosk 全螢幕展示模式** 即時連動。

### 4.6 畫面導覽與視覺設計

* **整體風格**：SFC 16-bit JRPG 視窗美學（深藍漸層視窗、雙層像素白框、清晰像素字體與高對比數值條）。
* **五大主畫面**（頂部像素頁籤切換 ＋ 右上角「角色切換」與「據點大螢幕 Kiosk 模式」按鈕）：
  1. **城鎮／房間地圖**：16-bit 俯視角房間畫面、家具與 NFC 互動點標示、離線角色 NPC 自動避障漫步與隨機氣泡台詞。
  2. **房間編輯器**：左側家具庫（分類選取）＋ 中間格網畫布（點擊放置／旋轉／刪除）＋ 右側預設模板與「發布同步（+2 DEX, +5 REP）」按鈕。
  3. **角色與打卡面板**：五維數值條、職業星等、已領悟技能清單、Daily Cap 進度，以及一鍵模擬 NFC/QR 行動按鈕（讀書、重訓、組鋼彈／手作、空間維護等），觸發時跳出升級或「💡 閃き！領悟新技能」經典演出。
  4. **E-Ink 公會卡模擬器**：1:1 比例與 2× 放大檢視的 `296×128` 黑白四灰階電子紙卡片外框，支援手動同步刷新動畫與下載點陣圖預覽。
  5. **專案進度看板**：生活實驗室／工作坊卡片列表，像素進度條與即時進度調整。

---

## 5. 交由實作者決定的細節（Left to the Builder）

以下工程細節由實作階段依本機環境最佳化，不影響產品體驗：
* Node.js HTTP 伺服器套件選用（如 `express` ＋ `ws`）與 SQLite 驅動選用（依本機 Node 版本優先採用內建 `node:sqlite` 或 `better-sqlite3`）。
* 初期 16-bit 家具、地板與角色精靈採程式化像素繪製（Canvas Pixel Matrix），同時預留 `client/public/assets/` 外部 PNG 圖檔覆蓋掛載點，後續可直接替換美術精稿。
* 單元測試框架採用 `vitest`（重點覆蓋 `rpgEngine.ts` 的經驗公式、Daily Cap、疲憊倍率、職業解鎖與閃燈泡判定）。
* 驗證與除錯用的內建種子資料（3 位示範角色、20 件常見據點家具、3 個生活實驗室示範專案）。

---

## 6. 交付驗證標準

1. 舊版 `README.md` 與 `docs/*.md` 已對齊新版 `kaga-me` 規格，且根目錄已建立 `PROJECT_MAP.md`。
2. 執行單一指令 `npm run dev` 後，前端與後端正常啟動，SQLite 自動建表與寫入種子資料。
3. 執行 `npm test` 時，RPG 規則引擎與核心 API 測試全數通過。
4. 在瀏覽器完成端對端驗證：打卡升級 → 觸發 E-Ink 公會卡刷新 → 在編輯器移動家具發布 → 另一視窗／Kiosk 模式即時看到房間擺設更新與離線 NPC 避障漫步。
