# 後端

後端分成兩個服務，共用同一個資料庫：

| 服務 | 位置 | 負責 | 時程 |
|---|---|---|---|
| API 伺服器 | `apps/server` | 帳號、登入、比賽紀錄、戰績、排行榜 | Phase 5 |
| 對戰伺服器 | `apps/game-server` | 線上對戰房間、配對、比賽判定（見 [online.md](online.md)） | Phase 7 |

這份文件說明 API 伺服器的實作方式，以及兩個服務共用的部分。

---

## 技術

| 項目 | 選擇 | 說明 |
|---|---|---|
| 框架 | Fastify | 內建 pino 日誌、外掛系統、`inject()` 方便測試 |
| 型別和驗證 | Zod + `fastify-type-provider-zod` | 路由的輸入輸出直接使用 `packages/shared` 的 Zod schema，TypeScript 自動推導型別 |
| 資料庫 | PostgreSQL + Prisma | schema 和 Prisma client 放在 `packages/db`，API 和對戰伺服器共用 |
| 密碼 | argon2 | 只存雜湊，不存明碼 |
| Token | JWT（access token）+ 隨機字串（refresh token） | 見[登入](#登入) |
| 外掛 | `@fastify/cors`、`@fastify/rate-limit`、`@fastify/helmet` | 跨來源、流量限制、安全標頭 |
| 測試 | Vitest + 測試用 PostgreSQL（Docker） | 見[測試](#測試) |

---

## 程式結構

```
apps/server/
├─ src/
│  ├─ app.ts              建立 Fastify app（測試也用這個，不會開 port）
│  ├─ server.ts           啟動伺服器、監聽 port
│  ├─ config.ts           讀取並用 Zod 驗證環境變數，缺少或格式錯誤就啟動失敗
│  ├─ plugins/
│  │  ├─ auth.ts          驗證 access token，把使用者放進 request.user
│  │  ├─ errors.ts        統一錯誤格式
│  │  ├─ db.ts            Prisma client
│  │  └─ security.ts      CORS、rate limit、helmet
│  └─ modules/
│     ├─ auth/            routes.ts、service.ts、service.test.ts、routes.test.ts
│     ├─ users/
│     ├─ matches/
│     └─ leaderboard/
├─ Dockerfile
└─ .env.example

packages/db/
├─ prisma/schema.prisma
├─ prisma/migrations/
└─ src/index.ts           匯出 Prisma client 和型別
```

### 分層

```
routes.ts   HTTP 層：路徑、用 Zod 驗證輸入、呼叫 service、回傳結果
   ↓
service.ts  商業邏輯：不知道 HTTP 和 Fastify 的存在，可以單獨測試
   ↓
Prisma      資料存取
```

- **routes 不寫商業邏輯**，service 不碰 `request` 和 `reply`
- service 出錯時丟出 `AppError(code, message)`，由 `plugins/errors.ts` 轉成 HTTP 回應

---

## API

所有路徑都以 `/v1` 開頭。需要登入的 API 要帶 `Authorization: Bearer <access token>`。

### 健康檢查
| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| GET | `/health` | – | 回傳 200 和 `{ "status": "ok" }`（`HealthResponseSchema`），部署平台用來確認服務正常 |

### 登入
| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| POST | `/v1/auth/guest` | – | 建立訪客帳號，回傳 token |
| POST | `/v1/auth/register` | 訪客 | 用 Email 和密碼把訪客升級為正式帳號，保留所有紀錄 |
| POST | `/v1/auth/login` | – | Email 和密碼登入 |
| POST | `/v1/auth/refresh` | – | 用 refresh token 換新的 access token 和 refresh token |
| POST | `/v1/auth/logout` | 是 | 作廢目前的 refresh token |
| POST | `/v1/auth/oauth/google` | – / 訪客 | Phase 6：用 Google ID token 登入或綁定 |
| POST | `/v1/auth/oauth/apple` | – / 訪客 | Phase 6：用 Apple identity token 登入或綁定 |

### 玩家
| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| GET | `/v1/me` | 是 | 自己的資料 |
| PATCH | `/v1/me` | 是 | 修改暱稱 |
| DELETE | `/v1/me` | 是 | 刪除帳號（上架必備，見[刪除帳號](#刪除帳號)） |
| GET | `/v1/me/stats` | 是 | 戰績總計 |
| GET | `/v1/me/matches?cursor=` | 是 | 比賽紀錄，分頁 |

### 比賽
| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| POST | `/v1/matches` | 是 | 上傳單機比賽結果（對 AI、同裝置雙人）；同一個 `clientMatchId` 重複上傳只會存一次 |

線上對戰的結果**不經過這個 API**，由對戰伺服器直接寫入資料庫。

### 排行榜
| 方法 | 路徑 | 登入 | 說明 |
|---|---|---|---|
| GET | `/v1/leaderboard?type=vs_ai&cursor=` | – | 對 AI 的勝場排行（非正式，見[排行榜](#排行榜)） |
| GET | `/v1/leaderboard?type=ranked&cursor=` | – | Phase 7：排位積分排行 |

### 分頁

用 cursor，不用頁碼（資料一直新增時，頁碼會跳號或重複）：

```json
{ "items": [ ... ], "nextCursor": "xxx 或 null" }
```

### 錯誤格式

```json
{ "error": { "code": "INVALID_INPUT", "message": "說明", "details": { } } }
```

| code | HTTP | 情況 |
|---|---|---|
| `INVALID_INPUT` | 400 | 輸入格式錯誤，`details` 放 Zod 的錯誤 |
| `UNAUTHORIZED` | 401 | 沒有 token、token 過期或無效 |
| `FORBIDDEN` | 403 | 沒有權限 |
| `NOT_FOUND` | 404 | 資源不存在 |
| `CONFLICT` | 409 | 例如 Email 已被註冊 |
| `RATE_LIMITED` | 429 | 請求太頻繁 |
| `INTERNAL` | 500 | 伺服器錯誤，訊息不包含內部細節 |

錯誤代碼定義在 `packages/shared`，前端依代碼顯示中文訊息。

---

## 資料表

完整定義在 `packages/db/prisma/schema.prisma`，這裡是設計重點。

```
User
  id            uuid, PK
  nickname      字串
  email         字串, unique, 可為空（訪客沒有）
  passwordHash  字串, 可為空（訪客、第三方登入沒有）
  isGuest       布林
  rating        整數, 預設 1200（Phase 7 排位用）
  createdAt / updatedAt / deletedAt

AuthIdentity                 第三方登入（Phase 6）
  userId → User
  provider      'google' | 'apple'
  providerUserId
  unique(provider, providerUserId)

RefreshToken
  id, userId → User
  tokenHash     只存雜湊
  expiresAt / revokedAt
  replacedById  換發後指向新的 token，用來偵測被盜用

Match
  id            uuid, PK
  mode          'vs_ai' | 'local_2p' | 'online_friend' | 'online_ranked'
  source        'client'（玩家上傳）| 'server'（對戰伺服器寫入）
  verified      布林，source = server 才是 true
  uploaderId    → User（source = client 時）
  clientMatchId 字串，unique(uploaderId, clientMatchId)，防止重複上傳
  aiDifficulty  可為空
  format        JSON：盤數、每盤局數
  score         JSON：每盤的局數、是否搶七
  startedAt / endedAt / createdAt

MatchPlayer
  matchId → Match, side 'A' | 'B'
  userId → User，可為空（AI 或同裝置的第二位玩家）
  isWinner
  stats         JSON：Ace、雙發失誤、致勝球、失誤、最長來回

PlayerStats                  由比賽紀錄累計，用來快速查詢
  userId → User, PK
  vsAiPlayed / vsAiWins
  onlinePlayed / onlineWins
  updatedAt
```

- **新增比賽和更新 PlayerStats 要在同一個交易（transaction）裡完成**，避免數字對不上
- 時間一律存 UTC
- 欄位的 JSON 格式用 `packages/shared` 的 Zod schema 驗證後才寫入

---

## 登入

### Token

| | Access token | Refresh token |
|---|---|---|
| 格式 | JWT（HS256），內容只有 `sub`（userId）、`isGuest`、`exp` | 隨機 32 bytes，資料庫只存雜湊 |
| 有效期 | 15 分鐘 | 30 天 |
| 用途 | 呼叫 API | 換發新的 token |

- **每次 refresh 都換發新的 refresh token**，舊的立刻作廢
- 已作廢的 refresh token 又被使用時，代表可能被盜用：作廢這個使用者的所有 refresh token，要求重新登入
- 用戶端透過 `platform/` 儲存 refresh token：網頁版存 localStorage，App 版存原生安全儲存。不用 cookie，因為 Capacitor App 和 API 不同網域，cookie 很難處理
- 網頁版設定 Content Security Policy，降低 token 被 XSS 偷走的風險

### 訪客流程

```
第一次開遊戲
  ├─ 有網路 → 背景呼叫 /auth/guest，拿到訪客帳號
  └─ 沒網路 → 照樣玩，紀錄先存在本機，有網路時再建立訪客帳號並同步

訪客想保留紀錄 → /auth/register（或 Phase 6 的 Google / Apple）
  → 同一個 userId 變成正式帳號，所有紀錄都保留
```

### 第三方登入（Phase 6）

- 用戶端取得 Google ID token 或 Apple identity token，送到後端
- 後端用 Google / Apple 的公鑰驗證 token，找到或建立 `AuthIdentity`
- 已登入的訪客呼叫時，把第三方帳號綁定到目前的帳號

---

## 離線同步

```
比賽結束 → 產生 clientMatchId（UUID）→ 存進本機「待上傳」佇列
         → 有網路就 POST /v1/matches
            ├─ 201 或 200（已經存過）→ 從佇列移除
            ├─ 400 → 資料有問題，移除並記錄
            └─ 網路錯誤、5xx → 留在佇列，下次開遊戲或恢復網路時重試
```

- 伺服器用 `unique(uploaderId, clientMatchId)` 保證重送不會重複存
- 重複上傳時回傳 200 和原本的紀錄，用戶端不需要區分

---

## 排行榜

**問題：** 單機比賽的結果是玩家自己上傳的，可以偽造，不能當正式排名。

**做法：**

| 階段 | 排行榜 | 可信度 |
|---|---|---|
| Phase 5 | 對 AI 的勝場數，畫面上標示「非正式」 | 低 |
| Phase 7 | 排位積分，只採用對戰伺服器寫入的比賽（`verified = true`） | 高 |
| 之後（選做） | 單機比賽上傳「seed + 輸入紀錄」，伺服器用 `packages/core` 重播驗證 | 高 |

最後一個做法能成立，是因為 `core` 的結果可以重現（見 [architecture.md](architecture.md#架構原則) 第 2 條）。

---

## 刪除帳號

App Store 和 Google Play 都要求 App 內可以刪除帳號。

- 刪除 Email、密碼雜湊、第三方登入、所有 refresh token
- 暱稱改成「已刪除的玩家」，設定 `deletedAt`
- 比賽紀錄保留（對手的歷史紀錄還需要），但不再連結到可以識別的個人資料
- 刪除後所有 token 立刻失效

---

## 安全

- **CORS：** 只允許這些來源
  - `https://jimmy-kang.github.io`（正式網頁版）
  - `http://localhost:5173`（開發）
  - `capacitor://localhost`（iOS App）
  - `https://localhost`（Android App）
- **Rate limit：**
  - 登入相關的 API：每個 IP 每分鐘 10 次
  - 其他 API：每個使用者每分鐘 100 次
- **密碼：** 至少 8 個字元，用 argon2 雜湊
- **日誌：** 不記錄密碼、token、Authorization 標頭；每個請求有 request id
- **機密資料：** 只放環境變數，repo 裡只有 `.env.example`

---

## 環境變數

| 變數 | 說明 |
|---|---|
| `NODE_ENV` | `development` / `test` / `production` |
| `PORT` | 預設 3000 |
| `DATABASE_URL` | PostgreSQL 連線字串 |
| `JWT_SECRET` | 至少 32 個字元的隨機字串 |
| `CORS_ORIGINS` | 允許的來源，逗號分隔 |
| `GOOGLE_CLIENT_ID` | Phase 6 |
| `APPLE_CLIENT_ID` | Phase 6 |
| `SENTRY_DSN` | 選填；沒有設定時不送錯誤 |

`config.ts` 啟動時用 Zod 驗證，缺少或格式錯誤就直接啟動失敗，不要等到執行到一半才出錯。

---

## 測試

| 層級 | 方式 | 範圍 |
|---|---|---|
| service | 直接呼叫 service 函式，連接測試資料庫 | 商業邏輯：訪客升級、token 換發、重複上傳 |
| routes | `app.inject()` 發送假的 HTTP 請求，不開 port | 驗證、權限、錯誤格式、狀態碼 |

- 用 Docker Compose 啟動測試專用的 PostgreSQL，和開發資料庫分開
- 每個測試檔案開始前清空資料表
- CI 用 GitHub Actions 的 PostgreSQL service 執行同樣的測試

---

## 部署

| 項目 | 預設 |
|---|---|
| API 伺服器 | Fly.io，東京（nrt），Docker |
| 資料庫 | 託管的 PostgreSQL，選東京或新加坡（Supabase、Neon 或 Fly.io Managed Postgres，見 [overview.md](overview.md#待決定事項)） |
| 資料庫 migration | 部署時先執行 `prisma migrate deploy`，成功後才換上新版本 |
| CI/CD | push 到 main 而且 `apps/server`、`packages/db`、`packages/shared` 有變動時，自動部署 |

- Dockerfile 用多階段建置，正式映像檔只包含執行需要的檔案
- 機密資料用部署平台的 secrets 設定，不寫進映像檔
- **Supabase：** 只當 PostgreSQL 使用（登入是自己寫的），之後換託管只要改 `DATABASE_URL`。Prisma 透過 Supabase 的連線池連線；免費專案長時間沒使用會被暫停，上線前確認方案
- **Fly.io：** 用多少付多少，決定前確認目前的價格
- **錯誤監控：** 正式環境接 Sentry（`SENTRY_DSN`），日誌過濾規則同[安全](#安全)

---

## 和對戰伺服器的關係（Phase 7）

- 兩個服務都使用 `packages/db` 存取同一個資料庫
- 對戰伺服器用同一個 `JWT_SECRET` 驗證玩家的 access token，不需要另外登入
- 線上比賽結束時，對戰伺服器直接寫入 `Match`（`source = server`、`verified = true`），並在同一個交易裡更新 `PlayerStats` 和 `rating`
