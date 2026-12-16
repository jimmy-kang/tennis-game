# 網球遊戲 Spec

這個資料夾是專案的規格，也是開發時的唯一依據。需求有變動時，先改這裡，再改程式。

| 文件 | 內容 |
|---|---|
| [overview.md](overview.md) | 專案目標、**MVP**、範圍、平台、待決定事項 |
| [architecture.md](architecture.md) | 技術選擇、repo 結構、架構原則 |
| [gameplay.md](gameplay.md) | 遊戲規則、操作、比賽流程、AI |
| [backend.md](backend.md) | 後端：程式結構、API、資料表、登入、離線同步、安全、測試、部署 |
| [online.md](online.md) | 線上對戰的同步方式、防作弊、部署 |
| [tasks.md](tasks.md) | **任務清單**：MVP 的順序、拆好的任務、依賴、驗收條件、進度 |

## 怎麼用

- **開始開發某個任務：** 在 Claude Code 輸入 `/dev-task 1.2`，或 `/dev-task` 讓它自動挑下一個可以做的任務（MVP 期間依 tasks.md 的 MVP 順序）
- **需求改變、要加減任務：** 輸入 `/spec-update`，並說明要改什麼
- **看進度：** 打開 [tasks.md](tasks.md)，每個任務都有「狀態」欄位
