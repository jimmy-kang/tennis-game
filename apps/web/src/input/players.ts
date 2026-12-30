// 依遊戲模式決定兩位球員的輸入來源

import type { PlayerId } from '@tennis/core';
import { createIdleInput, type InputSource } from './InputSource';
import { P1_LAYOUT, P2_LAYOUT, SOLO_LAYOUT, createKeyboardInput } from './keyboard';
import type { PlayMode } from './mode';

/**
 * 單人：玩家 1 可以用 WASD 或方向鍵，玩家 2 先不動（AI 在 2.5 加入）。
 * 雙人：玩家 1 用 WASD 和 J，玩家 2 用方向鍵和數字鍵盤 1（或 /）。
 */
export const createPlayerInputs = (
  target: EventTarget,
  mode: PlayMode,
): Record<PlayerId, InputSource> =>
  mode === '2p'
    ? { p1: createKeyboardInput(target, P1_LAYOUT), p2: createKeyboardInput(target, P2_LAYOUT) }
    : { p1: createKeyboardInput(target, SOLO_LAYOUT), p2: createIdleInput() };
