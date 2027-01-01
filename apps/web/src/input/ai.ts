// 電腦 AI 的輸入：每一幀讀比賽狀態，交給 core 的 decideAi 決定指令（架構原則 5：AI 也是一種輸入）

import {
  IDLE_COMMAND,
  createAiMemory,
  decideAi,
  type AiMemory,
  type GameParams,
  type MatchState,
  type PlayerId,
} from '@tennis/core';
import type { InputSource } from './InputSource';

/**
 * getState 回傳最新的比賽狀態（還沒開始時是 undefined）；params 是遊戲參數，
 * 開發模式在 Tweakpane 改 AI 參數會馬上生效。
 */
export const createAiInput = (
  id: PlayerId,
  getState: () => MatchState | undefined,
  params: GameParams,
  seed: number,
): InputSource => {
  let memory: AiMemory = createAiMemory(seed);
  return {
    read: () => {
      const state = getState();
      if (!state) return IDLE_COMMAND;
      const r = decideAi(state, id, memory, params);
      memory = r.memory;
      return r.command;
    },
    destroy: () => {},
  };
};
