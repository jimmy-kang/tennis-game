# 專案概觀

## 目標

做一款原創的網球遊戲：

1. **先做網頁版**，支援 RWD，桌機和手機瀏覽器都能玩
2. **之後包成 App**（iOS、Android），用同一份程式碼
3. **之後加上後端**：帳號、戰績、排行榜，最後是線上即時對戰

## 開發原則

- **好玩優先：** Phase 2 結束時要檢查「在手機上打起來好不好玩」，不好玩就先調整手感，不往下做
- **先離線單機，再連線：** 沒有網路也能玩，有網路時再同步紀錄
- **一份程式碼，多個平台：** 網頁、App 和伺服器共用遊戲邏輯
- **原創內容：** 角色、美術、音效、名稱都自己做，或使用授權允許的素材，不模仿現有的遊戲

## 範圍

### 要做
- 單人對電腦 AI（三種難度）
- 同一台裝置雙人對戰
- 完整網球規則：發球、二發、計分、Deuce、搶七、換場
- 鍵盤操作和手機觸控操作
- 帳號、比賽紀錄、排行榜
- 包成 iOS 和 Android App
- 線上對戰：好友房 → 快速配對 → 排位賽

### 暫時不做
- 真 3D 畫面
- 雙打
- 角色養成、商城、付費內容
- 觀戰和重播（之後再評估）
- 比賽中重新整理或關掉 App 後，繼續上一場比賽（之後再評估，做法見 [architecture.md](architecture.md#畫面切換)）
- 數據分析（上架前再評估，見待決定事項）

## 平台

| 平台 | 方式 | 時程 |
|---|---|---|
| 桌機瀏覽器 | 網頁 | Phase 2 起 |
| 手機瀏覽器 | 網頁（RWD、觸控） | Phase 3 起 |
| iOS / Android | Capacitor 包裝 | Phase 6 |

## 已決定事項

| 項目 | 決定 | 日期 |
|---|---|---|
| 介面 | React（建置工具維持 Vite，不用 Next.js） | 2026-12-10 |
| App 外殼 | Capacitor，不用 React Native 或 Swift / Kotlin 外殼 | 2026-12-10 |
| 畫面切換 | React Router hash 模式，不只用 Zustand 切換 | 2026-12-14 |
| 前端細節 | CSS Modules、TanStack Query（Phase 5 起）、Phaser 內建音效、文字集中在 `i18n/`、React Testing Library + Playwright、Sentry、PWA、Tweakpane | 2026-12-14 |
| 版本 | Node 24 LTS、React 19、pnpm 用 `packageManager` 固定 | 2026-12-14 |

原因見 [architecture.md](architecture.md#技術選擇)。

## 待決定事項

先用「預設」開發，之後確定了再用 `/spec-update` 更新。

| 項目 | 選項 | 預設 |
|---|---|---|
| 視角 | 俯視 / 後方視角 | **俯視**（比較好做） |
| 美術風格 | 先用色塊，之後再換 | **先用色塊** |
| 登入方式 | 訪客 / Email / Google / Apple | **訪客 + Email**，上架前加 Google 和 Apple |
| 網頁部署 | GitHub Pages / Vercel / Cloudflare Pages | **GitHub Pages**（repo 是公開的） |
| 後端部署 | Fly.io / Railway / Render | **Fly.io 東京** |
| 資料庫託管 | Supabase / Neon / Fly.io Managed Postgres | **Supabase 東京**（有免費方案；只當 PostgreSQL 使用，不用 Supabase Auth 和它的 API，見 [backend.md](backend.md#部署)） |
| 單機排行榜 | 非正式排行 / 重播驗證 / 不做 | **非正式排行**，重播驗證之後再評估（見 [backend.md](backend.md#排行榜)） |
| 即時對戰框架 | Colyseus / Socket.IO | **Colyseus**（房間、同步、配對、斷線重連都內建；Colyseus 的 Schema 只能放在 game-server，core 不能依賴它） |
| Phaser 版本 | Phaser 3 / Phaser 4 | **Phaser 3**；開始 0.2 前確認 Phaser 4 的狀態，Phase 4 換美術前再評估一次 |
| 數據分析 | 不做 / 自架 / 第三方服務 | **不做**；上架前再評估（會影響隱私權政策和 App Store 隱私標籤） |
