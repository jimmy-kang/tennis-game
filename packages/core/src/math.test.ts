import { describe, expect, it } from 'vitest';
import { clamp } from './math';

describe('clamp', () => {
  it('範圍內的值不變', () => {
    expect(clamp(5, 0, 10)).toBe(5);
  });

  it('小於最小值時回傳最小值', () => {
    expect(clamp(-3, 0, 10)).toBe(0);
  });

  it('大於最大值時回傳最大值', () => {
    expect(clamp(42, 0, 10)).toBe(10);
  });
});
