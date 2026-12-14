# 任務清單

## 說明

- **狀態：** `待辦` → `進行中` → `完成`；暫時不做的標 `擱置`
- **難度：** S 約半天到一天、M 約 2–3 天、L 約一週（一個人兼職開發的粗估）
- **依賴：** 列出的任務都「完成」後，才能開始這個任務
- **驗收：** 全部符合才算完成。有測試的項目，測試要通過
- 任務編號固定不變。刪除的任務標 `擱置` 並寫原因，不要重新編號

## 進度總覽

| Phase | 內容 | 任務數 | 完成 |
|---|---|---|---|
| 0 | 專案基礎 | 6 | 5 |
| 1 | 遊戲核心邏輯 | 8 | 0 |
| 2 | 可以玩的單機版 | 9 | 0 |
| 3 | RWD 和行動裝置 | 10 | 0 |
| 4 | 美術和手感 | 6 | 0 |
| 5 | 後端 MVP | 11 | 0 |
| 6 | 包成 App | 5 | 0 |
| 7 | 線上對戰 | 12 | 0 |

**檢查點：** Phase 2 和 3 完成後，在手機上實際玩過，確認好玩才進入 Phase 4 以後。

---

## Phase 0：專案基礎

### 0.1 建立 monorepo
- 狀態：完成 ｜ 難度：S ｜ 依賴：–
- 內容：pnpm workspaces、根目錄 TypeScript 設定（strict）、ESLint、Prettier、`.gitignore`（含 `.env`、`node_modules`、`dist`）、`.editorconfig`、Node 版本（`.nvmrc` 寫 24）、`package.json` 的 `packageManager` 固定 pnpm 版本（用 Corepack 啟用）；Markdown 不交給 Prettier 排版（spec 的表格手動排版）
- 驗收：
  - `pnpm install` 成功
  - `.nvmrc` 和 `packageManager` 都已設定
  - `pnpm lint`、`pnpm format:check` 可以執行
  - `.gitignore` 包含 `.env*`（但不排除 `.env.example`）

### 0.2 建立 apps/web 骨架
- 狀態：完成 ｜ 難度：S ｜ 依賴：0.1
- 內容：Vite + React 19 + Phaser 4 + TypeScript；React 的 `GameCanvas` 元件負責建立和銷毀 Phaser 遊戲，用 `import('phaser')` 動態載入；一個空的 MatchScene 顯示文字「Tennis」，上方疊一個 React 元件顯示標題；CSS Modules 和全域 CSS 變數檔；系統字型；介面文字放在 `src/i18n/zh-TW.ts`；ESLint `no-restricted-imports` 規則（見 [architecture.md](architecture.md#架構原則) 原則 9）
- 驗收：
  - `pnpm --filter web dev` 能在瀏覽器看到 Phaser 畫面和上方的 React 元件
  - `GameCanvas` 卸載後再掛載，不會產生兩個 Phaser 遊戲（React StrictMode 下也一樣）
  - `pnpm --filter web build` 成功，Phaser 被打包成獨立的 chunk
  - 在 `src/ui/` 裡 import `phaser` 時 lint 會報錯；在 `src/game/` 裡 import `react` 時 lint 會報錯
  - 標題文字來自 `src/i18n/zh-TW.ts`，元件裡沒有直接寫中文字串

### 0.3 建立 packages/core 骨架
- 狀態：完成 ｜ 難度：S ｜ 依賴：0.1
- 內容：套件結構、Vitest、一個範例測試；ESLint 規則禁止 import `phaser`，並禁止使用 `window`、`document`、`localStorage`、`Math.random`、`Date.now`
- 驗收：
  - `pnpm --filter core test` 通過
  - 在 core 寫 `Math.random()` 時 lint 會報錯
  - apps/web 可以 import `@tennis/core`

### 0.4 建立 packages/shared 骨架
- 狀態：完成 ｜ 難度：S ｜ 依賴：0.1
- 內容：套件結構，加入 Zod
- 驗收：apps/web 可以 import `@tennis/shared`

### 0.5 CI
- 狀態：完成 ｜ 難度：S ｜ 依賴：0.3
- 內容：GitHub Actions，在 push 和 PR 時執行 install、lint、typecheck、test、build；加上 Dependabot（`.github/dependabot.yml`），每週檢查 npm 套件和 GitHub Actions 的更新
- 驗收：
  - push 後 GitHub 的 Actions 頁面顯示綠勾
  - Dependabot 設定存在，GitHub 的 Insights → Dependency graph 頁面顯示已啟用

### 0.6 網頁版自動部署
- 狀態：進行中 ｜ 難度：S ｜ 依賴：0.2, 0.5
- 內容：push 到 main 而且 CI 的 check、test、build 都通過時，自動部署 apps/web 到 GitHub Pages（CI 的 `deploy` job）；Vite 的 `base` 設成相對路徑 `./`，GitHub Pages 的 `/tennis-game/` 和 Capacitor 都能用
- 驗收：`https://jimmy-kang.github.io/tennis-game/` 能看到畫面，圖片和 JS 都正常載入

---

## Phase 1：遊戲核心邏輯（packages/core）

這個 Phase 的所有程式都在 `packages/core`，每個任務都要有單元測試。

### 1.1 座標系統和常數
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.3
- 內容：球場尺寸、球網高度、發球區、向量型別和運算（見 [gameplay.md](gameplay.md#座標系統)）
- 驗收：常數和向量運算有測試

### 1.2 可設定 seed 的亂數和固定時間步長
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.3
- 內容：seed 亂數產生器（例如 mulberry32）；以「幀」為單位的時間，每秒 60 幀
- 驗收：同一個 seed 產生同一串數字（有測試）

### 1.3 球的物理
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.1, 1.2
- 內容：`stepBall(ball, dt)`：重力、空氣阻力、旋轉、落地反彈
- 驗收：
  - 測試：從固定高度落下會反彈，而且彈得比原本低
  - 測試：上旋的球比沒有旋轉的球落地更早
  - 測試：同樣的初始狀態跑 600 幀，結果完全相同

### 1.4 碰撞和界內判定
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.3
- 內容：球網碰撞（掛網、擦網）、落點在界內或界外、是否落在指定的發球區
- 驗收：測試涵蓋壓線算界內、掛網、擦網過、落在錯的發球區

### 1.5 計分狀態機
- 狀態：待辦 ｜ 難度：M ｜ 依賴：0.3
- 內容：分、局、盤、Deuce、Advantage、搶七、換發球、換場；可以設定盤數和每盤局數
- 驗收：
  - 測試：40:40 之後要連贏兩分
  - 測試：6:6 進入搶七，搶七要領先 2 分
  - 測試：搶七的發球順序正確
  - 測試：奇數局後換場
  - 測試：3 盤 2 勝打完 2:0 就結束

### 1.6 擊球模型
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.3
- 內容：`applyHit(state, hitEvent)`：依時機、球種、瞄準方向計算球的初速度和旋轉（見 [gameplay.md](gameplay.md#擊球)）
- 驗收：
  - 測試：完美時機、瞄準中間的平擊會落在對方場地內
  - 測試：太晚的時機會讓落點偏向一側
  - 測試：同樣的輸入產生同樣的結果

### 1.7 比賽流程狀態機
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.4, 1.5, 1.6
- 內容：發球準備 → 發球 → 對打 → 得分 → 下一分；處理二發、雙發失誤、Let、兩跳、出界；輸入是每位球員的指令，輸出是新的狀態
- 驗收：
  - 測試：可以用程式模擬一整局，比分正確
  - 測試：雙發失誤會給對方得分
  - 測試：擦網落在正確發球區會重發

### 1.8 球員移動
- 狀態：待辦 ｜ 難度：S ｜ 依賴：1.1
- 內容：依移動指令更新位置，有最高速度和加速度，不能跑過球網
- 驗收：測試涵蓋速度上限和不能越過球網

---

## Phase 2：可以玩的單機版

### 2.1 畫出球場、球、影子
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.2, 1.1
- 內容：用色塊畫出俯視角的球場和線；球的大小和影子依高度 z 變化
- 驗收：畫面上可以看到球場，用測試數值放球時影子位置正確

### 2.2 輸入抽象層和鍵盤
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.2
- 內容：`InputSource` 介面輸出指令（移動、擊球種類、瞄準）；鍵盤實作（見 [gameplay.md](gameplay.md#操作)）
- 驗收：遊戲程式只依賴 `InputSource`，沒有直接讀取鍵盤

### 2.3 球員顯示和揮拍
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.8, 2.1, 2.2
- 內容：球員用色塊顯示，移動和揮拍有簡單的動畫或顏色變化
- 驗收：可以用鍵盤在場上移動和揮拍

### 2.4 連接 core 的遊戲迴圈
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.7, 2.3
- 內容：固定時間步長的遊戲迴圈，每幀把輸入交給 core、把 core 的狀態畫出來；畫面不做任何規則判斷
- 驗收：可以發球、擊球，球的飛行和反彈正確；畫面更新率改變時遊戲速度不變

### 2.5 電腦 AI
- 狀態：待辦 ｜ 難度：M ｜ 依賴：2.4
- 內容：實作 `InputSource` 的 AI：預測落點、移動、擊球誤差、三種難度（見 [gameplay.md](gameplay.md#電腦-ai)）
- 驗收：
  - 可以和電腦來回對打
  - 簡單難度一般玩家能贏，困難難度明顯比較難

### 2.6 記分板
- 狀態：待辦 ｜ 難度：S ｜ 依賴：2.4, 2.9
- 內容：React 元件，從 store 讀取比分；顯示分、局、盤、發球方；得分時顯示原因（出界、掛網、兩跳、Ace）
- 驗收：
  - 打完一局，記分板正確
  - 測試：用 React Testing Library，store 的比分改變時記分板顯示正確

### 2.7 同一台裝置雙人
- 狀態：待辦 ｜ 難度：S ｜ 依賴：2.4
- 內容：第二位玩家的鍵盤配置
- 驗收：兩人可以在同一台電腦對打

### 2.8 調整手感
- 狀態：待辦 ｜ 難度：L ｜ 依賴：2.5
- 內容：調整擊球時機的寬鬆度、球速、球員速度、AI 參數；所有參數集中在一個設定檔；開發模式加上 Tweakpane 面板，可以即時調整參數，並顯示 FPS 和 core 的狀態
- 驗收：
  - 參數都在同一個檔案，可以快速調整
  - 開發模式可以用 Tweakpane 即時改參數，不用重新整理；正式版不包含 Tweakpane
  - 找至少 2 個人試玩，記錄回饋並調整

### 2.9 React 和 Phaser 的橋接
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.2, 2.4
- 內容：用 Zustand 建立 `store/`：比賽階段、比分、暫停狀態；React → Phaser 的指令（開始比賽、暫停、繼續、離開）；Phaser → React 的事件（得分、比賽結束）。只在狀態改變時更新，不每一幀更新
- 驗收：
  - React 和 Phaser 沒有互相直接 import 或呼叫，只透過 store
  - 比賽進行中 React 元件不會每一幀重新渲染（用 React DevTools Profiler 確認）
  - 測試：store 的指令和事件

---

## Phase 3：RWD 和行動裝置

### 3.1 畫面縮放
- 狀態：待辦 ｜ 難度：S ｜ 依賴：2.1
- 內容：Phaser Scale Manager FIT 模式，邏輯解析度 1280×720，支援高解析度螢幕
- 驗收：從手機到 4K 螢幕，球場都不變形；Retina 螢幕上不模糊

### 3.2 觸控操作
- 狀態：待辦 ｜ 難度：M ｜ 依賴：2.2
- 內容：`InputSource` 的觸控實作：左側虛擬搖桿、右側擊球按鈕；觸控裝置自動顯示，桌機不顯示
- 驗收：在手機上可以完整打完一局

### 3.3 React 選單
- 狀態：待辦 ｜ 難度：M ｜ 依賴：0.2, 2.9, 3.8
- 內容：React 元件：主選單（單人、雙人、設定）、難度選擇、暫停選單、設定（音量、比賽長度）；用 3.8 的路由切換頁面；透過 store 開始和暫停比賽；RWD
- 驗收：在手機直式、橫式和桌機上排版都正常

### 3.4 螢幕方向
- 狀態：待辦 ｜ 難度：S ｜ 依賴：3.1
- 內容：比賽中直式時顯示「請旋轉手機」並自動暫停
- 驗收：手機轉直式時暫停並顯示提示，轉回橫式可以繼續

### 3.5 安全區域、全螢幕、音效解鎖
- 狀態：待辦 ｜ 難度：S ｜ 依賴：3.1
- 內容：處理 iPhone 瀏海的安全區域；支援全螢幕；使用者第一次點擊後解鎖音效
- 驗收：iPhone 上的按鈕不會被瀏海或底部橫條擋住

### 3.6 平台轉接層（網頁版）
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.2
- 內容：`Platform` 介面（儲存、震動、分享）和網頁版實作；設定改成透過這一層儲存
- 驗收：遊戲程式裡沒有直接使用 `localStorage` 或 `navigator.vibrate`

### 3.7 實機測試
- 狀態：待辦 ｜ 難度：S ｜ 依賴：3.2, 3.3, 3.4, 3.5
- 內容：在 iOS Safari 和 Android Chrome 實際玩，記錄問題；Android 要包含一台中低階手機
- 驗收：
  - 兩個平台都能完整打完一盤，沒有卡住或嚴重延遲
  - 中低階 Android 手機上，比賽中維持 60fps（用 Tweakpane 的 FPS 顯示確認）

### 3.8 路由：重新整理和上一頁
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.2, 2.9
- 內容：React Router hash 模式（`createHashRouter`）；頁面 `#/`、`#/settings`、`#/match`（戰績、排行榜、好友房的頁面在 5.7、7.7 加入）；進入比賽頁時透過 store 下「開始比賽」指令；比賽中用 `useBlocker` 把上一頁改成開啟暫停選單（見 [architecture.md](architecture.md#畫面切換)）
- 驗收：
  - 在設定頁重新整理，還是在設定頁；部署到 GitHub Pages 後也一樣，不會 404
  - 比賽中重新整理，回到主選單
  - 比賽中按瀏覽器上一頁（或手機往右滑），開啟暫停選單，不離開比賽
  - Phaser 的程式沒有 import `react-router`（lint 檢查）

### 3.9 離線網頁版（PWA）
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.6, 3.5
- 內容：vite-plugin-pwa；快取網頁和素材；有新版本時顯示「有更新，重新整理」的提示；可以加到主畫面
- 驗收：
  - 開過一次之後，斷網重新整理仍然可以打開並和電腦對打
  - 部署新版本後，舊版的頁面會顯示更新提示，點了之後換成新版本

### 3.10 E2E 冒煙測試
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.5, 3.3, 3.8
- 內容：Playwright，3–5 個測試：主選單 → 開始比賽 → 暫停 → 離開；設定頁重新整理；比賽中上一頁開啟暫停選單；用手機尺寸和觸控再跑一次；加進 CI
- 驗收：
  - `pnpm --filter web e2e` 通過
  - CI 會執行 E2E 測試

---

## Phase 4：美術和手感

### 4.1 角色和球場美術
- 狀態：待辦 ｜ 難度：L ｜ 依賴：2.8
- 內容：原創的角色和球場圖，換掉色塊；素材要確認授權；圖片打包成 texture atlas；顏色要讓色盲玩家也分得清楚（見 [architecture.md](architecture.md#無障礙)）
- 驗收：
  - 素材來源和授權記錄在 `apps/web/public/assets/CREDITS.md`
  - 用色盲模擬工具（例如 Chrome DevTools 的 Rendering → Emulate vision deficiencies）檢查，球、球場線、兩位球員都分得清楚

### 4.2 動畫
- 狀態：待辦 ｜ 難度：M ｜ 依賴：4.1
- 內容：跑步、正手、反手、發球、勝利動畫
- 驗收：所有動作都有對應的動畫

### 4.3 音效和音樂
- 狀態：待辦 ｜ 難度：M ｜ 依賴：3.5
- 內容：擊球、落地、掛網、觀眾、背景音樂；音量設定；用 Phaser Sound Manager 播放，每個音效提供 m4a 和 ogg；React 的按鈕音效透過 store 事件交給 Phaser 播放
- 驗收：素材授權記錄在 CREDITS.md；音量設定有效

### 4.4 擊球回饋
- 狀態：待辦 ｜ 難度：M ｜ 依賴：2.8
- 內容：完美擊球的特效、畫面震動、殺球時的短暫慢動作、手機震動（透過平台轉接層）
- 驗收：
  - 完美擊球和一般擊球在視覺上明顯不同
  - 系統開啟「減少動態效果」時，沒有畫面震動和慢動作

### 4.5 教學
- 狀態：待辦 ｜ 難度：M ｜ 依賴：2.8, 3.2
- 內容：第一次進入遊戲時的教學：移動、擊球時機、發球、球種
- 驗收：沒玩過的人看完教學後能打出來回

### 4.6 結算畫面
- 狀態：待辦 ｜ 難度：S ｜ 依賴：2.6
- 內容：React 元件，比賽結束後顯示比分、Ace 數、失誤數、最長來回
- 驗收：數據和實際比賽一致

---

## Phase 5：後端 MVP

設計見 [backend.md](backend.md)。

### 5.1 建立 apps/server
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.1
- 內容：照 [backend.md](backend.md#程式結構) 建立結構：`app.ts`、`server.ts`、`config.ts`（用 Zod 驗證環境變數）、`plugins/errors.ts`（統一錯誤格式）；Docker Compose 啟動開發和測試用的 PostgreSQL；`.env.example`
- 驗收：
  - `pnpm --filter server dev` 啟動後，`GET /health` 回傳 200
  - 缺少必要的環境變數時，啟動失敗並說明缺少哪一個
  - 測試：用 `app.inject()` 呼叫 `/health`；不存在的路徑回傳 404 和統一錯誤格式

### 5.2 建立 packages/db 和資料表
- 狀態：待辦 ｜ 難度：S ｜ 依賴：5.1
- 內容：`packages/db` 放 Prisma schema 和 client；依 [backend.md](backend.md#資料表) 建立 User、RefreshToken、Match、MatchPlayer、PlayerStats（AuthIdentity 留到 6.4）；第一個 migration
- 驗收：
  - `prisma migrate dev` 成功
  - apps/server 從 `@tennis/db` import Prisma client
  - `unique(uploaderId, clientMatchId)` 限制存在

### 5.3 共用 API 格式
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.4
- 內容：在 packages/shared 定義：各 API 的請求和回應 Zod schema、錯誤代碼、分頁格式、比分和比賽數據的 JSON 格式；後端用 `fastify-type-provider-zod` 套用
- 驗收：前後端都從 shared import 型別，沒有重複定義

### 5.4 帳號系統
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.2, 5.3
- 內容：依 [backend.md](backend.md#登入) 實作 `/v1/auth/guest`、`register`、`login`、`refresh`、`logout`；`plugins/auth.ts` 驗證 access token；refresh token 每次換發，資料庫只存雜湊；argon2 密碼雜湊；`GET`、`PATCH /v1/me`
- 驗收：
  - 測試：訪客建立、訪客升級後 userId 不變、Email 重複回傳 409、錯誤密碼回傳 401
  - 測試：refresh 後舊的 refresh token 無法再使用
  - 測試：重複使用已作廢的 refresh token 時，這個使用者的所有 refresh token 都失效
  - 測試：過期的 access token 回傳 401

### 5.5 比賽紀錄 API
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.3, 5.4
- 內容：`POST /v1/matches`（只接受 `vs_ai`、`local_2p`）、`GET /v1/me/stats`、`GET /v1/me/matches`（cursor 分頁）；新增比賽和更新 PlayerStats 在同一個交易
- 驗收：
  - 測試：格式錯誤回傳 400 和 `INVALID_INPUT`
  - 測試：同一個 `clientMatchId` 上傳兩次只存一筆，第二次回傳 200
  - 測試：上傳 `online_ranked` 被拒絕
  - 測試：PlayerStats 的數字和比賽紀錄一致

### 5.6 排行榜 API
- 狀態：待辦 ｜ 難度：S ｜ 依賴：5.5
- 內容：`GET /v1/leaderboard?type=vs_ai`，依對 AI 的勝場排序，cursor 分頁；排除已刪除的帳號
- 驗收：測試：排序正確、分頁不重複不遺漏、已刪除的帳號不出現

### 5.7 前端串接
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.5, 3.3, 3.6
- 內容：`api/` client（原生 `fetch`、用 shared 的 Zod schema 驗證回應、自動帶 token、401 時自動 refresh 一次）；戰績和排行榜用 TanStack Query 讀取（排行榜用 `useInfiniteQuery`）；token 透過 `platform/` 儲存；依 [backend.md](backend.md#訪客流程) 自動建立訪客；依 [backend.md](backend.md#離線同步) 實作待上傳佇列；React 頁面：註冊和登入、個人戰績（`#/stats`）、排行榜（`#/leaderboard`，標示「非正式」）；登入狀態放在 store
- 驗收：
  - 斷網打完一場，恢復網路後紀錄出現在後端，而且只有一筆
  - 訪客註冊後，之前的紀錄還在
  - access token 過期時，使用者不會被登出

### 5.8 部署後端
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.5, 5.9
- 內容：依 [backend.md](backend.md#部署) 建立 Dockerfile（多階段）；部署 API 到 Fly.io 東京，資料庫用託管的 PostgreSQL；部署時先執行 migration；CI 在相關目錄有變動時自動部署；CI 測試使用 PostgreSQL service
- 驗收：
  - 正式網頁版可以登入並上傳紀錄
  - 機密資料只在部署平台的 secrets，沒有出現在 repo 或映像檔

### 5.9 安全設定
- 狀態：待辦 ｜ 難度：S ｜ 依賴：5.4
- 內容：依 [backend.md](backend.md#安全) 設定 CORS 白名單、rate limit、helmet；日誌過濾密碼和 token；網頁版加上 Content Security Policy
- 驗收：
  - 測試：不在白名單的來源被 CORS 拒絕
  - 測試：登入 API 一分鐘超過 10 次回傳 429
  - 日誌裡看不到密碼、token 和 Authorization 標頭

### 5.10 刪除帳號
- 狀態：待辦 ｜ 難度：S ｜ 依賴：5.4, 5.7
- 內容：`DELETE /v1/me`，依 [backend.md](backend.md#刪除帳號) 處理；前端設定頁加上刪除帳號（需要再次確認）
- 驗收：
  - 測試：刪除後 Email 和密碼雜湊被清除、所有 token 失效、比賽紀錄保留但不再連到個人資料
  - 測試：刪除後可以用同一個 Email 重新註冊

### 5.11 錯誤監控
- 狀態：待辦 ｜ 難度：S ｜ 依賴：0.6, 5.8
- 內容：網頁版和 API 伺服器接上 Sentry；`SENTRY_DSN` 沒有設定時不送出；送出前過濾 token、Email、Authorization 標頭；上傳 source map，但正式網頁不公開 source map
- 驗收：
  - 正式網頁版和 API 刻意丟出一個錯誤，Sentry 上看得到，而且堆疊顯示原始的 TypeScript 檔名和行數
  - Sentry 的事件裡看不到 token、Email 和 Authorization 標頭

---

## Phase 6：包成 App

### 6.1 加入 Capacitor
- 狀態：待辦 ｜ 難度：S ｜ 依賴：3.7
- 內容：產生 iOS 和 Android 專案
- 驗收：模擬器上可以打開 App 並打完一局

### 6.2 平台轉接層（App 版）
- 狀態：待辦 ｜ 難度：S ｜ 依賴：3.6, 6.1
- 內容：用 Capacitor 外掛實作儲存、震動、分享；Android 返回鍵（App 外掛）：選單頁執行上一頁、比賽中開啟暫停選單、主選單時關閉 App；App 版接上 Sentry
- 驗收：
  - App 版設定重開後仍然保留；擊球時手機會震動
  - Android 比賽中按返回鍵開啟暫停選單，在主選單按返回鍵關閉 App

### 6.3 圖示、啟動畫面、鎖定橫向
- 狀態：待辦 ｜ 難度：S ｜ 依賴：6.1
- 驗收：兩個平台的圖示和啟動畫面正確，比賽畫面固定橫向

### 6.4 Google 和 Apple 登入
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.4, 6.1
- 內容：網頁和 App 都支援；新增 AuthIdentity 資料表；依 [backend.md](backend.md#第三方登入phase-6) 實作 `/v1/auth/oauth/google`、`/v1/auth/oauth/apple`，後端用公鑰驗證 token；已登入的訪客可以綁定
- 驗收：兩種方式都能登入並綁定同一個帳號

### 6.5 上架準備
- 狀態：待辦 ｜ 難度：M ｜ 依賴：6.3, 6.4, 5.10
- 內容：隱私權政策、確認 App 內可以刪除帳號（5.10）、商店截圖和說明、TestFlight 和 Google Play 內部測試
- 驗收：兩個平台的測試版都能安裝

---

## Phase 7：線上對戰

設計見 [online.md](online.md)。

### 7.1 確認 core 的結果可重現
- 狀態：待辦 ｜ 難度：M ｜ 依賴：1.7
- 內容：測試：同樣的 seed 和輸入序列，在 Node 和瀏覽器跑出同樣的結果
- 驗收：重播測試通過：記錄一場比賽的輸入，重播後比分和球的位置完全相同

### 7.2 建立 apps/game-server
- 狀態：待辦 ｜ 難度：M ｜ 依賴：5.1
- 內容：Colyseus 伺服器，可以建立和加入房間；加入房間時用同一個 `JWT_SECRET` 驗證玩家的 access token（見 [backend.md](backend.md#和對戰伺服器的關係phase-7)）
- 驗收：
  - 兩個瀏覽器分頁可以加入同一個房間
  - 沒有 token 或 token 無效時無法加入

### 7.3 定義房間狀態和事件格式
- 狀態：待辦 ｜ 難度：S ｜ 依賴：7.2, 0.4
- 內容：在 packages/shared 定義房間狀態、擊球事件、移動同步的格式
- 驗收：前後端都從 shared import

### 7.4 伺服器執行比賽
- 狀態：待辦 ｜ 難度：L ｜ 依賴：7.1, 7.3
- 內容：伺服器用 core 執行比賽流程；驗證擊球事件；判定落點和計分
- 驗收：
  - 不合理的擊球事件（太遠、太快、力道超過上限）會被拒絕（有測試）
  - 比分只由伺服器更新

### 7.5 用戶端網路層
- 狀態：待辦 ｜ 難度：L ｜ 依賴：7.4
- 內容：網路對手實作 `InputSource`；送出擊球事件；收到對手擊球時快轉追上延遲
- 驗收：兩個分頁可以完整打完一局

### 7.6 移動同步和內插
- 狀態：待辦 ｜ 難度：M ｜ 依賴：7.5
- 驗收：模擬 150ms 延遲時，對手移動看起來平順

### 7.7 好友房介面
- 狀態：待辦 ｜ 難度：M ｜ 依賴：7.2, 3.3
- 內容：React 頁面 `#/room/:code`：建立房間、顯示房號和邀請連結、輸入房號加入、等待對手；房間狀態放在 store
- 驗收：
  - 兩台不同裝置可以用房號配對
  - 打開邀請連結會直接加入房間；在等待頁重新整理，還在同一個房間

### 7.8 延遲模擬工具
- 狀態：待辦 ｜ 難度：S ｜ 依賴：7.5
- 內容：開發模式可以設定人工延遲（100、200、300ms）和封包遺失率
- 驗收：設定 200ms 延遲時仍然可以正常對打

### 7.9 斷線重連
- 狀態：待辦 ｜ 難度：M ｜ 依賴：7.5
- 內容：30 秒內重連就繼續，超過就判定棄權；處理 App 切到背景
- 驗收：比賽中關掉 Wi-Fi 再打開，可以接著比賽

### 7.10 線上比賽結果寫入資料庫
- 狀態：待辦 ｜ 難度：S ｜ 依賴：7.4, 5.5
- 內容：對戰伺服器透過 `@tennis/db` 寫入 Match（`source = server`、`verified = true`），並在同一個交易裡更新 PlayerStats
- 驗收：
  - 結果只能由對戰伺服器寫入，用戶端無法偽造（`POST /v1/matches` 不接受線上模式）
  - 測試：PlayerStats 的線上戰績和比賽紀錄一致

### 7.11 部署對戰伺服器
- 狀態：待辦 ｜ 難度：M ｜ 依賴：7.4
- 內容：部署到東京或新加坡；遊戲畫面顯示 ping
- 驗收：台灣連線的 ping 在 80ms 以內

### 7.12 快速配對和排位賽
- 狀態：待辦 ｜ 難度：M ｜ 依賴：7.11
- 內容：快速配對，30 秒沒配到人改和 AI 對打；排位積分（Elo 或 Glicko），存在 `User.rating`；`GET /v1/leaderboard?type=ranked`
- 驗收：兩個帳號可以自動配對；比賽後積分正確更新；排位排行榜只採用 `verified = true` 的比賽
