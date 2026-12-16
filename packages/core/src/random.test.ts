import { describe, expect, it } from 'vitest';
import { createRng, nextRandom, randomRange, type RngState } from './random';

const take = (seed: number, count: number): number[] => {
  let state: RngState = createRng(seed);
  const values: number[] = [];
  for (let i = 0; i < count; i += 1) {
    const r = nextRandom(state);
    values.push(r.value);
    state = r.state;
  }
  return values;
};

describe('seed 亂數', () => {
  it('同一個 seed 產生同一串數字', () => {
    expect(take(42, 1000)).toEqual(take(42, 1000));
  });

  it('不同的 seed 產生不同的數字', () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });

  it('數值都在 [0, 1) 之間，而且分布大致平均', () => {
    const values = take(7, 10000);
    expect(values.every((v) => v >= 0 && v < 1)).toBe(true);
    const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
    expect(mean).toBeGreaterThan(0.48);
    expect(mean).toBeLessThan(0.52);
  });

  it('狀態是純資料：從中間的狀態繼續，結果和一路跑下來相同', () => {
    const first = nextRandom(createRng(99));
    const resumed = nextRandom(first.state);
    const all = take(99, 2);
    expect(resumed.value).toBe(all[1]);
  });

  it('randomRange 的數值在指定範圍內', () => {
    let state = createRng(3);
    for (let i = 0; i < 1000; i += 1) {
      const r = randomRange(state, -2, 5);
      expect(r.value).toBeGreaterThanOrEqual(-2);
      expect(r.value).toBeLessThan(5);
      state = r.state;
    }
  });
});
