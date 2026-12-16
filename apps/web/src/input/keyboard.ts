// 鍵盤輸入，按鍵配置見 docs/spec/gameplay.md 的操作
//
// 使用 KeyboardEvent.code（實體按鍵的位置），不受鍵盤語系和輸入法影響。

import { vec2, type PlayerCommand } from '@tennis/core';
import type { InputSource } from './InputSource';

export type KeyLayout = Readonly<{
  up: readonly string[];
  down: readonly string[];
  left: readonly string[];
  right: readonly string[];
  flat: readonly string[];
}>;

/** 單人：WASD 或方向鍵移動，J 擊球 */
export const SOLO_LAYOUT: KeyLayout = {
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  flat: ['KeyJ'],
};

/** 同一台裝置雙人時的玩家 1：WASD 移動，J 擊球 */
export const P1_LAYOUT: KeyLayout = {
  up: ['KeyW'],
  down: ['KeyS'],
  left: ['KeyA'],
  right: ['KeyD'],
  flat: ['KeyJ'],
};

/** 同一台裝置雙人時的玩家 2：方向鍵移動，數字鍵盤 1 擊球；筆電沒有數字鍵盤時用 / */
export const P2_LAYOUT: KeyLayout = {
  up: ['ArrowUp'],
  down: ['ArrowDown'],
  left: ['ArrowLeft'],
  right: ['ArrowRight'],
  flat: ['Numpad1', 'Slash'],
};

/** 正在輸入文字時（例如開發用的調參數面板），不當成遊戲操作 */
const isTyping = (event: KeyboardEvent): boolean => {
  const el = event.target;
  return (
    typeof HTMLElement !== 'undefined' &&
    el instanceof HTMLElement &&
    (el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName))
  );
};

/** 監聽 target 上的按鍵，記錄按著的鍵和「按下過」的鍵 */
export const createKeyTracker = (target: EventTarget, captured: readonly string[]) => {
  const held = new Set<string>();
  const pressed = new Set<string>();
  const capturedSet = new Set(captured);

  const onDown = (e: Event) => {
    const event = e as KeyboardEvent;
    if (!capturedSet.has(event.code) || isTyping(event)) return;
    event.preventDefault(); // 方向鍵和空白鍵不要捲動頁面
    if (!event.repeat) pressed.add(event.code);
    held.add(event.code);
  };
  const onUp = (e: Event) => {
    held.delete((e as KeyboardEvent).code);
  };
  // 切到別的視窗時放開所有按鍵，避免球員一直往同一個方向跑
  const onBlur = () => held.clear();

  target.addEventListener('keydown', onDown);
  target.addEventListener('keyup', onUp);
  target.addEventListener('blur', onBlur);

  return {
    isHeld: (codes: readonly string[]) => codes.some((c) => held.has(c)),
    /** 從上次呼叫之後有沒有按下過其中一個鍵；呼叫後清除 */
    consumePress: (codes: readonly string[]) => {
      const hit = codes.some((c) => pressed.has(c));
      for (const c of codes) pressed.delete(c);
      return hit;
    },
    destroy: () => {
      target.removeEventListener('keydown', onDown);
      target.removeEventListener('keyup', onUp);
      target.removeEventListener('blur', onBlur);
    },
  };
};

export const createKeyboardInput = (target: EventTarget, layout: KeyLayout): InputSource => {
  const keys = createKeyTracker(target, Object.values(layout).flat());
  const axis = (negative: readonly string[], positive: readonly string[]) =>
    (keys.isHeld(positive) ? 1 : 0) - (keys.isHeld(negative) ? 1 : 0);

  return {
    read: (): PlayerCommand => ({
      move: vec2(axis(layout.left, layout.right), axis(layout.down, layout.up)),
      shot: keys.consumePress(layout.flat) ? 'flat' : null,
    }),
    destroy: keys.destroy,
  };
};
