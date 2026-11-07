# kaga-me (加賀・芽 / Kaga Me)
> **我獨自升級之現實世界模擬器 (Solo Leveling Real-World Simulator)**  
> 讓參與加賀生活的人，以 RPG 方式與現實世界互動，透過生活實踐升級自我。

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Status](https://img.shields.io/badge/Status-Designing-blue.svg)]()
[![Platform](https://img.shields.io/badge/Platform-Web%20%7C%20ESP32-success.svg)]()

---

## 📖 專案願景 (Vision)
**kaga-me** 將現實日常昇華為一場沉浸式冒險：
- 藉由**讀書、運動、工作、生活實踐**，提升角色能力值與角色等級。
- 透過**小型隨身液晶裝置（子機）與空間物聯網**，達成現實物件與數位世界的雙向互動。
- 玩家離線時，化身為虛擬角色在**加賀世界地圖**中漫步與生活（動森/朋友收集模式）。
- 結合**生活實驗室、工作坊、在地政策與社會參與**，打造加賀專屬的現實世界升級遊戲。

---

## 📚 完整企劃與技術文件

| 文件 | 說明 | 連結 |
| :--- | :--- | :--- |
| **🎮 遊戲機制設計書** | 核心屬性 (HP/MP/STR/DEX/INT)、職業晉升、技能、裝備、紙娃娃與遠端遊玩規則 | [GAME_DESIGN.md](docs/GAME_DESIGN.md) |
| **🖥️ 主機與伺服器架構** | 加賀世界地圖、空間擺設即時更新、生活實驗室儀表板、公民參與與政策數據整合 | [SYSTEM_ARCHITECTURE.md](docs/SYSTEM_ARCHITECTURE.md) |
| **📟 子機硬體規格書** | 隨身液晶裝置規格、紙娃娃顯示、NFC/BLE 物件互動、手機連動與計步/GPS 擴充 | [HARDWARE_SPEC.md](docs/HARDWARE_SPEC.md) |

---

## 🏗️ 系統全景架構

```mermaid
graph TD
    subgraph RealWorld [現實世界 Real World]
        RW1[生活實踐: 讀書 / 運動 / 工作]
        RW2[實體空間: 房間擺設 / NFC標籤 / 啞鈴 / 書桌]
        RW3[公眾事務: 生活實驗室 / 工作坊 / 在地政策]
    end

    subgraph Client [隨身終端 Portable Device]
        Dev[小型液晶子機 M5StickC / ESP32]
        Dev -->|NFC/計時/計步| DevState[角色能力 / 像素紙娃娃 / 任務狀態]
    end

    subgraph Server [加賀主機伺服器 Host Server]
        Map[加賀世界地圖<br>房間狀態同步 & 離線角色漫步]
        Lab[生活實驗室 & 專案進度追蹤]
        Civic[公民參與儀表板<br>參考橫濱財政Dashboard]
        DB[(玩家數值 & 日誌資料庫)]
    end

    RealWorld -->|互動感應| Client
    Client <-->|數據雙向同步| Server
    Server -->|遠端連線| Remote[遠端玩家: 組隊戰鬥 / PK / 動森收集]
```

---

## 📊 核心能力系統速覽

| 數值 | 現實對應行為 | 遊戲內作用與機制 |
| :--- | :--- | :--- |
| **HP (生命)** | 作息規律、睡眠、健康管理 | 充沛時全經驗 +20%；防過勞機制（過勞需至加賀休息區打卡回復）；戰鬥生存血量 |
| **MP (魔力)** | 專注力 (Willpower)、心流狀態 | 開啟「心流專注」經驗加倍 Buff；戰鬥與技能施放消耗資源 |
| **力量 (STR)** | 重訓、有氧運動、體力活動 | 提升物理輸出與耐力；解鎖體能活動與戶外修繕專案 |
| **靈巧 (DEX)** | 手作輸出（組模型、繪圖、寫作、料理、木工、Coding） | 提升創作爆擊率；將實體產出鍛造為獨一無二的虛擬裝備道具 |
| **智力 (INT)** | 閱讀、研討會、深度討論、學術探索 | 累積讀書心得點數、解鎖閱讀清單、為團隊提供學習光環 |

---

## 🗺️ 開發路線圖 (Roadmap)

### Phase 1: 概念規格與核心架構 ✅
- [x] 確立企劃願景與遊戲機制
- [x] 建立完整文件庫 (Game Design, System Architecture, Hardware Spec)
- [x] 初始化 GitHub 儲存庫 `kaga-me`

### Phase 2: 主機後端與地圖原型 (In Progress)
- [ ] 建立角色屬性、裝備與打卡記錄之資料庫模型
- [ ] 開發 加賀世界地圖 Web 儀表板原型（自有空間與周邊區域）
- [ ] 整合生活實驗室專案進度追蹤

### Phase 3: 隨身子機硬體原型開發
- [ ] ESP32 / M5Stack 液晶像素 UI 與紙娃娃外觀展示
- [ ] NFC 物件碰觸感應與專注計時器模組
- [ ] 子機與主機 API 同步

### Phase 4: 公民參與與遠端社交
- [ ] 整合地方政策、預算與組織資訊儀表板（參考橫濱市財政儀表板）
- [ ] 遠端組隊戰鬥、PK 與離線漫步事件系統

---

*Powered by Kaga Living Lab × Real-world RPG*
