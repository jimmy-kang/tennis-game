import { describe, expect, it } from 'vitest';
import { DT, FPS, advanceFixedStep, framesToSeconds, secondsToFrames } from './time';

/** 用某個畫面更新率跑 seconds 秒，回傳遊戲總共跑了幾幀 */
const simulate = (refreshRate: number, seconds: number): number => {
  let accumulatorMs = 0;
  let total = 0;
  for (let i = 0; i < refreshRate * seconds; i += 1) {
    const r = advanceFixedStep(accumulatorMs, 1000 / refreshRate);
    total += r.steps;
    accumulatorMs = r.accumulatorMs;
  }
  return total;
};

describe('時間', () => {
  it('每秒 60 幀', () => {
    expect(FPS).toBe(60);
    expect(DT).toBeCloseTo(1 / 60);
  });

  it('秒和幀互相換算', () => {
    expect(secondsToFrames(1)).toBe(60);
    expect(secondsToFrames(0.5)).toBe(30);
    expect(framesToSeconds(90)).toBe(1.5);
  });
});

describe('固定時間步長', () => {
  it('畫面更新率不同時，每秒跑的幀數相同', () => {
    for (const rate of [30, 60, 75, 120, 144]) {
      expect(Math.abs(simulate(rate, 10) - 600)).toBeLessThanOrEqual(1);
    }
  });

  it('不到一幀的時間會累積到下一次', () => {
    const first = advanceFixedStep(0, 10);
    expect(first.steps).toBe(0);
    const second = advanceFixedStep(first.accumulatorMs, 10);
    expect(second.steps).toBe(1);
  });

  it('一次經過太久時最多跑 maxSteps 幀，剩下的時間丟掉', () => {
    const r = advanceFixedStep(0, 5000, 5);
    expect(r).toEqual({ steps: 5, accumulatorMs: 0 });
  });

  it('負的經過時間視為 0', () => {
    expect(advanceFixedStep(5, -100).steps).toBe(0);
  });
});
