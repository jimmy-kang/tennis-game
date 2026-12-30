import { afterEach, describe, expect, it } from 'vitest';
import type { InputSource } from './InputSource';
import { createPlayerInputs } from './players';

const press = (code: string) =>
  window.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }));
const release = (code: string) => window.dispatchEvent(new KeyboardEvent('keyup', { code }));

let sources: InputSource[] = [];
afterEach(() => {
  for (const s of sources) s.destroy();
  sources = [];
  for (const code of ['ArrowRight', 'KeyD']) release(code);
});

const create = (mode: 'solo' | '2p') => {
  const inputs = createPlayerInputs(window, mode);
  sources = [inputs.p1, inputs.p2];
  return inputs;
};

describe('兩位球員的輸入', () => {
  it('單人：方向鍵控制玩家 1，玩家 2 不動', () => {
    const { p1, p2 } = create('solo');
    press('ArrowRight');
    press('KeyJ');
    expect(p1.read()).toEqual({ move: { x: 1, y: 0 }, shot: 'flat' });
    expect(p2.read()).toEqual({ move: { x: 0, y: 0 }, shot: null });
  });

  it('雙人：WASD 和 J 給玩家 1，方向鍵和 / 給玩家 2', () => {
    const { p1, p2 } = create('2p');
    press('KeyD');
    press('ArrowRight');
    press('KeyJ');
    press('Numpad1');
    expect(p1.read()).toEqual({ move: { x: 1, y: 0 }, shot: 'flat' });
    expect(p2.read()).toEqual({ move: { x: 1, y: 0 }, shot: 'flat' });
    release('KeyD');
    press('Slash');
    expect(p1.read()).toEqual({ move: { x: 0, y: 0 }, shot: null });
    expect(p2.read()).toEqual({ move: { x: 1, y: 0 }, shot: 'flat' });
  });
});
