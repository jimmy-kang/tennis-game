# 架構

## 整體架構

```
┌─────────────────────────────────────────────────┐
│  用戶端（同一份程式碼）                           │
│   瀏覽器 (RWD)   iOS App   Android App          │
│        └──────────┴──── Capacitor 原生外殼 ─┘    │
│   React 介面 ←→ 事件與狀態 (Zustand) ←→ Phaser   │
│   平台轉接層：儲存、震動、登入、音效              │
└──────────────┬──────────────────────┬───────────┘
               │ REST (HTTPS)         │ WebSocket
┌──────────────┴───────┐   ┌──────────┴──────────────┐
│  API 伺服器（Fastify）│   │  對戰伺服器（Colyseus）   │
│  登入、戰績、排行榜   │   │  房間、配對、比賽判定     │
└──────────┬───────────┘   └──────────┬──────────────┘
           └───── PostgreSQL (Prisma) ─┘

共用：packages/core（物理、規則、計分）、packages/shared（API 型別）
```

## 技術選擇

| 部分 | 技術 | 主要原因 |
|---|---|---|
| 語言 | TypeScript | 前後端共用程式碼 |
| 專案管理 | pnpm workspaces（monorepo） | 一個 commit 同時改前後端和共用套件 |
| 遊戲引擎 | Phaser 4 | 成熟的 2D 網頁引擎，包成 App 不用改 |
| 建置 | Vite | 快、設定少；打包成靜態檔案，方便包成 App 和部署到 GitHub Pages |
| 介面 | React，疊在遊戲畫面上 | 選單、登入、戰績、排行榜、好友房的頁面和狀態多，用元件比較好維護；RWD、表單、文字也比較好處理 |
| 介面狀態 | Zustand | 輕量，React 和 Phaser 都能讀寫同一份狀態 |
| 包成 App | Capacitor | 原生外殼（真正的 Xcode / Android Studio 專案）裡用 WebView 跑網頁；需要原生功能時用外掛，或自己用 Swift / Kotlin 寫外掛。見 [App（Capacitor）](#appcapacitor) |
| 畫面切換 | React Router，hash 模式（`createHashRouter`） | 重新整理、上一頁、分享連結都正常；GitHub Pages 和 Capacitor 不用額外設定。見 [畫面切換](#畫面切換) |
| 樣式 | CSS Modules + CSS 變數 | Vite 內建、樣式不互相影響；safe-area 和橫直式用一般 CSS 最直接；顏色和間距集中在 CSS 變數，換美術時只改一處 |
| 伺服器資料 | TanStack Query（Phase 5 起） | 戰績、排行榜的快取、重試、cursor 分頁（`useInfiniteQuery`）都內建。伺服器資料放 TanStack Query，遊戲和介面狀態放 Zustand |
| 呼叫後端 | 原生 `fetch` + `packages/shared` 的 Zod schema 驗證回應 | 不需要額外套件；前後端用同一份格式 |
| 音效 | Phaser Sound Manager | Phaser 已內建 Web Audio 和第一次點擊後解鎖音效；React 的按鈕音效透過 store 發出事件，由 Phaser 播放 |
| 介面文字 | 集中在 `src/i18n/zh-TW.ts`，暫時不用 i18n 套件 | 先只做繁體中文；文字一開始就集中，之後加英文只要新增一個檔案再換成 i18n 套件 |
| 後端 | Node.js + Fastify | 能直接 import `packages/core` |
| 資料庫 | PostgreSQL + Prisma | 關聯資料、排行榜查詢、自動產生型別 |
| 資料驗證 | Zod | 前後端共用 API 格式 |
| 即時對戰 | Colyseus | 房間、狀態同步、配對、斷線重連都內建 |
| 測試 | Vitest | 跟 Vite 同一套，設定最少；測 core、store、後端 |
| 元件測試 | React Testing Library | 只測有邏輯的元件（表單、依 store 顯示的記分板） |
| E2E 測試 | Playwright（3–5 個冒煙測試） | 自動檢查主要流程，並用手機尺寸跑一次；Phaser 的 canvas 不檢查畫面內容，只檢查 React 介面和 store |
| CI | GitHub Actions | push 時自動跑 lint 和測試 |
| 套件更新 | Dependabot | repo 是公開的，套件漏洞要盡快修補 |
| 錯誤監控 | Sentry（Phase 5 起） | 手機 WebView 上的錯誤在自己的電腦上看不到 |
| 離線網頁版 | vite-plugin-pwa（Phase 3） | 「先離線單機」：網頁版第一次開過之後，斷網也能玩，也能加到主畫面 |
| 調參數工具 | Tweakpane（只在開發模式） | 調整手感時即時改參數，不用重新整理（2.11 加入） |

### 版本

| 項目 | 版本 | 原因 |
|---|---|---|
| Node | 24（LTS），寫在 `.nvmrc` | 前端、後端、CI、部署用同一個版本 |
| pnpm | 寫在 `package.json` 的 `packageManager`，用 Corepack 啟用 | 所有人和 CI 都用同一個版本，lockfile 不會不一致 |
| React | 19 | 目前的主要版本 |
| TypeScript | 6.0（`~6.0.0`） | typescript-eslint 還不支援 TypeScript 7（只支援到 6.0）；它支援 7 之後再升級 |
| Phaser | 4（4.x 最新版） | Phaser 3 從 2025-05 的 3.90.0 之後停止更新；Phaser 4 在 2026-04 正式發布並持續維護。網路上的範例多半是 Phaser 3，寫法要對照 Phaser 4 文件 |

### 不採用的方案

| 方案 | 原因 |
|---|---|
| Next.js | 遊戲不需要 SEO 和伺服器端渲染；包成 App 和部署到 GitHub Pages 都要額外設定 |
| React Native 外殼 + WebView | 網頁版仍然需要網頁介面，選單要寫兩套，兩邊溝通也麻煩 |
| Swift / Kotlin 外殼 | 同上，而且 iOS 和 Android 要各寫一套 |
| React Native 重寫遊戲 | 無法在網頁上執行，違背網頁優先 |
| Cordova | Capacitor 是它的後繼者，Cordova 已經很少更新 |
| 只做 PWA | 不能上架；iOS 的 PWA 限制多（例如 Safari 不支援震動） |
| Tauri（行動版） | 行動版外掛生態還不成熟，原生部分要寫 Rust |
| 只用 Zustand 切換畫面 | 重新整理會回到主選單，瀏覽器的上一頁（手機往右滑）會直接離開遊戲 |
| 一般網址模式的路由（`createBrowserRouter`） | GitHub Pages 不能設定「找不到就回傳 index.html」，重新整理會 404 |
| Tailwind | 遊戲介面大多是自訂風格，優勢不明顯，還多一套寫法 |
| Howler | Phaser 已內建音效，不需要第二套 |
| App 線上熱更新（Live Update） | 流程變複雜，還要注意 Apple 審核規定；照正常流程上架更新 |

App 成為主力、網頁版不再重要時，才重新評估 React Native。

## Repo 結構

```
tennis-game/
├─ apps/
│  ├─ web/                    遊戲前端
│  │  └─ src/
│  │     ├─ game/             Phaser 場景、角色、特效
│  │     ├─ input/            輸入抽象層
│  │     ├─ ui/               React 元件和頁面：選單、記分板、設定、登入、排行榜；路由設定
│  │     ├─ store/            Zustand 狀態、React 和 Phaser 之間的事件
│  │     ├─ i18n/             介面文字（React 和 Phaser 共用）
│  │     ├─ platform/         平台轉接層（web / native）
│  │     ├─ net/              線上對戰的網路層
│  │     ├─ api/              呼叫後端的 client
│  │     └─ main.ts
│  ├─ server/                 API 伺服器（Fastify），結構見 backend.md
│  └─ game-server/            對戰伺服器（Colyseus）
├─ packages/
│  ├─ core/                   純遊戲邏輯
│  ├─ shared/                 API 型別、Zod schema、錯誤代碼、常數
│  └─ db/                     Prisma schema、migration、client（server 和 game-server 共用）
├─ docs/spec/                 規格（就是這裡）
└─ .github/workflows/
```

### 共用套件的匯出方式

- `packages/*` 直接匯出 TypeScript 原始碼（`"exports": { ".": "./src/index.ts" }`），不先建置。Vite 和 Vitest 可以直接讀，改了 core 不用重新建置
- `packages/core` 的 `tsconfig.json` 不載入 DOM 和 Node 的型別（`lib: ["ES2022"]`、`types: []`），寫到瀏覽器 API 時型別檢查就會報錯，和 ESLint 規則雙重把關
- Phase 5 的後端用 Node 執行時，要再決定怎麼讀這些原始碼（例如建置成 JS，或用 tsx），在 5.1 處理

## 架構原則

這些原則是為了讓之後「包成 App」和「線上對戰」不需要重寫。違反時要先更新 spec 並說明原因。

1. **`packages/core` 是純邏輯：** 不能 import Phaser、不能用 `window`、`document`、`localStorage`。這樣伺服器才能執行同一份程式碼
2. **可重現的結果：** `core` 裡不使用 `Math.random()`，一律用可以設定 seed 的亂數；時間用「第幾幀」計算，不用 `Date.now()`；物理使用固定時間步長（每秒 60 次）。這樣同樣的輸入在用戶端和伺服器會算出同樣的結果
3. **輸入抽象化：** 遊戲只認得「移動、擊球」這類指令，不管指令來自鍵盤、觸控、AI 還是網路
4. **擊球是獨立事件：** `applyHit(state, hitEvent)`，不能散落在畫面程式裡。線上對戰時傳送的就是這個事件
5. **AI 也是一種輸入：** AI 只輸出指令，不直接修改遊戲狀態
6. **平台功能都經過 `platform/`：** 儲存、震動、登入、分享都不直接呼叫瀏覽器 API，App 版只要換掉這一層
7. **畫面只負責顯示：** Phaser 從 `core` 讀取狀態來畫，不自己算規則
8. **伺服器是權威：** 比分、輸贏只由伺服器寫入資料庫，伺服器只接收「動作」，不接收「結果」
9. **React 只處理介面，不參與每一幀：** 球和球員的位置由 Phaser 畫；React 只在比分、比賽階段、選單狀態改變時更新。React 和 Phaser 只透過 `store/` 的狀態和事件溝通，不互相直接呼叫。React 元件裡不寫遊戲規則，`packages/core` 也不能依賴 React。用 ESLint 的 `no-restricted-imports` 自動檢查：`src/ui/**` 不能 import `phaser` 和 `src/game/**`（唯一例外是 `src/game/mount.ts`：`GameCanvas` 用 `import()` 載入它來建立和銷毀遊戲）；`src/game/**` 不能 import `react`、`react-router` 和 `src/ui/**`
10. **路由管「在哪一頁」，store 管「頁面裡的資料」：** Phaser 只讀 store，不讀路由。進入比賽頁時，React 透過 store 對 Phaser 下「開始比賽」的指令

## 程式風格

- **函式一律用 arrow function：** `export const mountGame = () => {}`，不用 `function mountGame() {}`，也不用 `const f = function () {}`
- **例外：** class 的方法和 constructor 維持一般寫法（例如 Phaser 場景的 `create()`）。改成 arrow function 屬性的話，子類別不能覆寫，也不能呼叫 `super`。generator 沒有 arrow 寫法，寫成 `const gen = function* () {}`
- ESLint 的 `func-style` 和 `no-restricted-syntax` 自動檢查
- 格式交給 Prettier，lint 交給 ESLint，不另外手動規定

## 畫面切換

使用 React Router 的 hash 模式，網址像 `https://jimmy-kang.github.io/tennis-game/#/leaderboard`。`#` 後面的內容不會送到伺服器，所以重新整理時伺服器只會回傳 `index.html`，再由 React Router 顯示對應的頁面。

| 頁面 | 網址 | 重新整理後 |
|---|---|---|
| 主選單 | `#/` | 回到主選單 |
| 設定、戰績、排行榜 | `#/settings`、`#/stats`、`#/leaderboard` | 回到同一頁，資料重新讀取 |
| 好友房 | `#/room/:code` | 回到同一個房間；這個網址也是邀請連結 |
| 比賽 | `#/match` | 比賽資料只在記憶體裡，回到主選單 |

- **比賽中按上一頁或往右滑：** 用 `useBlocker` 攔下來，改成開啟暫停選單（繼續／離開比賽），不直接離開
- **Android 返回鍵（App 版）：** 透過 `platform/` 監聽。選單頁執行上一頁，比賽中開啟暫停選單，在主選單時才關閉 App
- **比賽中重新整理後繼續比賽：** 暫時不做。core 的狀態是純資料、結果可重現，之後要做時，每一分結束透過 `platform/` 存一份快照即可

## RWD

- **遊戲畫面：** 固定邏輯解析度 1280×720，用 Phaser Scale Manager 的 FIT 模式等比例縮放
- **介面：** React 元件 + CSS，一般網頁 RWD 的做法
- **方向：** 比賽時固定橫向，直式時顯示「請旋轉手機」；選單直式和橫式都能用
- **操作：** 桌機用鍵盤；觸控裝置顯示虛擬搖桿和按鈕；依裝置自動切換
- **行動裝置細節：** 處理安全區域（safe-area-inset）、高解析度螢幕（devicePixelRatio）、使用者第一次點擊後才能播放音效

## 前端效能

- **延遲載入 Phaser：** `GameCanvas` 裡用 `import('phaser')` 動態載入。先顯示 React 選單，進入比賽前才載入 Phaser（約 1MB）
- **系統字型：** 介面和 Phaser 的文字都用 `system-ui, "PingFang TC", "Noto Sans TC", sans-serif`，不載入中文字型檔（通常好幾 MB）
- **目標：** 中低階 Android 手機上，比賽中維持 60fps
- **素材（Phase 4）：** 圖片打包成 texture atlas；音效同時提供 m4a 和 ogg

## 無障礙

- 球、球場線、兩位球員的顏色，色盲玩家也要分得清楚（不能只靠紅綠區分）
- 系統開啟「減少動態效果」（`prefers-reduced-motion`）時，關掉畫面震動和慢動作

## App（Capacitor）

- **為什麼選 Capacitor：** 網頁程式不用改就能放進 App，網頁版和 App 版只差 `platform/` 這一層；產生的是真正的 Xcode / Android Studio 專案，可以正常上架；一份 TypeScript 程式碼，一個人也能維護三個平台。其他方案的比較見[不採用的方案](#不採用的方案)
- **原生功能：** 先用官方外掛：Preferences（儲存）、Haptics（震動）、Share（分享）、App（返回鍵、切到背景）、Splash Screen、Screen Orientation；沒有現成外掛時才自己寫
- **風險：** 低階 Android 的 WebView 效能。對策：React 不參與每一幀、Phaser 用 WebGL、Phase 3 就在中低階 Android 實機測試（3.7）

## 安全

- `.env`、密碼、API key 不能 commit（repo 是公開的）
- 環境變數範本放在 `.env.example`，只放變數名稱，不放真實值
- **前端環境變數：** 只能用 `VITE_` 開頭的變數，而且只能放公開的值（例如 API 網址）。`VITE_` 變數會被打包進網頁，所有人都看得到
- **錯誤監控：** 送到 Sentry 前過濾掉 token、Email、Authorization 標頭
