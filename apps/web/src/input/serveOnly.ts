// 暫時的對手輸入：只會發球，其他時候不動。
// 單人模式在電腦 AI（2.5）完成前用這個，比賽才不會卡在電腦發球的時候。2.5 會換成真正的 AI。

import { IDLE_COMMAND, vec2, type MatchState, type PlayerId } from '@tennis/core';
import type { InputSource } from './InputSource';

/** 輪到 id 發球時，等 delayFrames 幀就發球；只讀比賽狀態，不改狀態 */
export const createServeOnlyInput = (
  id: PlayerId,
  getState: () => MatchState | undefined,
  delayFrames = 45,
): InputSource => {
  let readySince: number | null = null;
  return {
    read: () => {
      const s = getState();
      if (!s || s.phase.type !== 'serveReady' || s.score.server !== id) {
        readySince = null;
        return IDLE_COMMAND;
      }
      readySince ??= s.rally.frame;
      if (s.rally.frame - readySince < delayFrames || s.rally.players[id].swing) {
        return IDLE_COMMAND;
      }
      return { move: vec2(0, 0), shot: 'flat' };
    },
    destroy: () => {},
  };
};
