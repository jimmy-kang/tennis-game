import { afterEach, describe, expect, it } from 'vitest';
import {
  P1_LAYOUT,
  P2_LAYOUT,
  SOLO_LAYOUT,
  createKeyTracker,
  createKeyboardInput,
} from './keyboard';

const press = (code: string, repeat = false) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { code, repeat, cancelable: true }));
const release = (code: string) => window.dispatchEvent(new KeyboardEvent('keyup', { code }));

let cleanup: (() => void)[] = [];
afterEach(() => {
  for (const c of cleanup) c();
  cleanup = [];
});

const input = (layout = SOLO_LAYOUT) => {
  const source = createKeyboardInput(window, layout);
  cleanup.push(source.destroy);
  return source;
};

describe('鍵盤輸入', () => {
  it('WASD 和方向鍵都能移動；遠端（畫面上方）是 +y', () => {
    const source = input();
    press('KeyW');
    press('KeyD');
    expect(source.read().move).toEqual({ x: 1, y: 1 });
    release('KeyW');
    release('KeyD');
    press('ArrowLeft');
    press('ArrowDown');
    expect(source.read().move).toEqual({ x: -1, y: -1 });
  });

  it('同時按相反方向會互相抵消，放開後停止', () => {
    const source = input();
    press('KeyA');
    press('KeyD');
    expect(source.read().move.x).toBe(0);
    release('KeyA');
    release('KeyD');
    expect(source.read().move).toEqual({ x: 0, y: 0 });
  });

  it('擊球鍵按一次只觸發一次，按住不放不會連續揮拍', () => {
    const source = input();
    press('KeyJ');
    press('KeyJ', true); // 按住時瀏覽器送出的重複事件
    expect(source.read().shot).toBe('flat');
    expect(source.read().shot).toBeNull();
  });

  it('切到別的視窗時放開所有按鍵', () => {
    const source = input();
    press('KeyD');
    window.dispatchEvent(new Event('blur'));
    expect(source.read().move.x).toBe(0);
  });

  it('雙人的按鍵互不影響', () => {
    const p1 = input(P1_LAYOUT);
    const p2 = input(P2_LAYOUT);
    press('ArrowRight');
    press('Slash');
    expect(p1.read()).toEqual({ move: { x: 0, y: 0 }, shot: null });
    expect(p2.read()).toEqual({ move: { x: 1, y: 0 }, shot: 'flat' });
  });

  it('destroy 之後不再收到按鍵', () => {
    const source = createKeyboardInput(window, SOLO_LAYOUT);
    source.destroy();
    press('KeyD');
    expect(source.read().move.x).toBe(0);
    release('KeyD');
  });

  it('在輸入框裡打字不算遊戲操作', () => {
    const source = input();
    const field = document.createElement('input');
    document.body.append(field);
    field.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyD', bubbles: true }));
    expect(source.read().move.x).toBe(0);
    field.remove();
  });

  it('createKeyTracker 可以單獨用來偵測按鍵', () => {
    const keys = createKeyTracker(window, ['KeyR']);
    cleanup.push(keys.destroy);
    press('KeyR');
    expect(keys.consumePress(['KeyR'])).toBe(true);
    expect(keys.consumePress(['KeyR'])).toBe(false);
  });
});
