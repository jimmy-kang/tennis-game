# 網球遊戲

原創的 2.5D 網球遊戲。先做網頁版（RWD），之後用 Capacitor 包成 App，並加上後端和線上對戰。

前端：Vite + React（介面）+ React Router hash 模式（頁面）+ Phaser 4（遊戲畫面）+ Zustand（狀態）+ TypeScript，pnpm monorepo。

**目前目標：MVP**（桌機上對簡單難度的電腦打完一盤短盤）。範圍見 [docs/spec/overview.md](docs/spec/overview.md#mvp)，順序見 [docs/spec/tasks.md](docs/spec/tasks.md#mvp)。

## Spec

`docs/spec/` 是開發的唯一依據，先讀 [docs/spec/README.md](docs/spec/README.md)。

- 實作任務：使用 `dev-task` skill（`/dev-task <編號>`）
- 修改需求或任務：使用 `spec-update` skill（`/spec-update`）

## 重要規則

完整原則見 [docs/spec/architecture.md](docs/spec/architecture.md#架構原則)，最重要的幾條：

- `packages/core` 是純邏輯：不能 import Phaser，也不能用 `window`、`document`、`localStorage`、`Math.random`、`Date.now`
- 規則判斷都在 core，畫面只負責顯示
- React 只處理介面，不每一幀更新；React 和 Phaser 只透過 `store/` 溝通
- 路由管「在哪一頁」，store 管「頁面裡的資料」；Phaser 只讀 store，不讀路由
- 輸入一律透過 `InputSource`（鍵盤、觸控、AI、網路都是）
- 平台功能（儲存、震動等）都經過 `platform/`
- 函式一律用 arrow function（`const f = () => {}`）；例外只有 class 的方法和 constructor。ESLint 會檢查
- repo 是公開的：不能 commit `.env`、密碼、API key

## 溝通

- 使用繁體中文
- push 前先問使用者
