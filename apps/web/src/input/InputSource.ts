// 輸入抽象層，見 docs/spec/architecture.md 的架構原則 3
//
// 遊戲程式只依賴 InputSource，不直接讀取鍵盤或觸控。鍵盤、觸控、AI、網路對手都實作這個介面。

import { IDLE_COMMAND, type PlayerCommand } from '@tennis/core';

export type InputSource = Readonly<{
  /** 每一幀呼叫一次，回傳這一幀的指令 */
  read: () => PlayerCommand;
  /** 移除事件監聽 */
  destroy: () => void;
}>;

/** 不做任何動作的輸入，例如沒有人控制的球員 */
export const createIdleInput = (): InputSource => ({
  read: () => IDLE_COMMAND,
  destroy: () => {},
});
