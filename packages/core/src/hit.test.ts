import { describe, expect, it } from 'vitest';
import type { Ball } from './ball';
import { halfCourt, isInside } from './court';
import {
  applyHit,
  landingPoint,
  netClearance,
  solveShot,
  timingQuality,
  type Aim,
  type HitEvent,
} from './hit';
import { DEFAULT_PARAMS } from './params';
import { createRng } from './random';
import { vec2, vec3 } from './vector';

const params = DEFAULT_PARAMS;

/** 近端底線附近、腰的高度，球正在飛向近端球員 */
const incoming: Ball = { pos: vec3(0.5, -11, 0.9), vel: vec3(0, -15, -2) };

const hitEvent = (timing: number, aim: Aim = { x: 0, depth: 0 }): HitEvent => ({
  frame: 100,
  playerId: 'p1',
  position: vec2(0, -11.5),
  shotType: 'flat',
  aim,
  timing,
});

const landing = (timing: number, seed: number, aim?: Aim) => {
  const r = applyHit(incoming, hitEvent(timing, aim), createRng(seed), params);
  const p = landingPoint(r.ball, params.ball);
  if (!p) throw new Error('球沒有落地');
  return p;
};

describe('時機的判定', () => {
  it('依和最佳時機相差的幀數分成完美、稍早／稍晚、太早／太晚', () => {
    expect(timingQuality(0, params.hit)).toBe('perfect');
    expect(timingQuality(-2, params.hit)).toBe('perfect');
    expect(timingQuality(3, params.hit)).toBe('good');
    expect(timingQuality(-6, params.hit)).toBe('poor');
  });
});

describe('擊球模型', () => {
  it('完美時機、瞄準中間的平擊會落在對方場地內，而且安全過網', () => {
    for (let seed = 0; seed < 50; seed += 1) {
      const r = applyHit(incoming, hitEvent(0), createRng(seed), params);
      expect(netClearance(r.ball, params.ball)).toBeGreaterThan(0);
      expect(isInside(landing(0, seed), halfCourt('far'))).toBe(true);
    }
  });

  it('太晚的時機會讓落點偏向一側', () => {
    const avgX = (timing: number) => {
      let sum = 0;
      for (let seed = 0; seed < 50; seed += 1) sum += landing(timing, seed).x;
      return sum / 50;
    };
    // 近端球員太晚：推向右手邊（+x）；太早：拉向左手邊（-x）
    expect(avgX(-7) - avgX(0)).toBeGreaterThan(1.5);
    expect(avgX(7) - avgX(0)).toBeLessThan(-1.5);
  });

  it('太早或太晚比完美時機更容易出界或掛網', () => {
    const misses = (timing: number) => {
      let count = 0;
      for (let seed = 0; seed < 100; seed += 1) {
        const r = applyHit(incoming, hitEvent(timing), createRng(seed), params);
        const p = landingPoint(r.ball, params.ball);
        if (netClearance(r.ball, params.ball) < 0 || !p || !isInside(p, halfCourt('far')))
          count += 1;
      }
      return count;
    };
    expect(misses(0)).toBe(0);
    expect(misses(-7)).toBeGreaterThan(20);
  });

  it('同樣的輸入產生同樣的結果', () => {
    const a = applyHit(incoming, hitEvent(3, { x: 1, depth: 1 }), createRng(5), params);
    const b = applyHit(incoming, hitEvent(3, { x: 1, depth: 1 }), createRng(5), params);
    expect(a).toEqual(b);
  });

  it('瞄準方向會改變落點：左右、深淺', () => {
    const center = landing(0, 1);
    expect(landing(0, 1, { x: -1, depth: 0 }).x).toBeLessThan(center.x - 2);
    expect(landing(0, 1, { x: 1, depth: 0 }).x).toBeGreaterThan(center.x + 2);
    expect(landing(0, 1, { x: 0, depth: 1 }).y).toBeGreaterThan(center.y + 1);
    expect(landing(0, 1, { x: 0, depth: -1 }).y).toBeLessThan(center.y - 2);
  });

  it('遠端球員打回近端場地', () => {
    const ball: Ball = { pos: vec3(0, 11, 0.9), vel: vec3(0, 15, -2) };
    const event: HitEvent = { ...hitEvent(0), playerId: 'p2', position: vec2(0, 11.5) };
    const r = applyHit(ball, event, createRng(1), params);
    const p = landingPoint(r.ball, params.ball);
    expect(p && isInside(p, halfCourt('near'))).toBe(true);
  });

  it('很低的球也能用完美時機打過網', () => {
    const low: Ball = { pos: vec3(0, -11, 0.15), vel: vec3(0, -10, -1) };
    const r = applyHit(low, hitEvent(0), createRng(2), params);
    expect(netClearance(r.ball, params.ball)).toBeGreaterThan(params.hit.netMargin - 0.01);
  });
});

describe('solveShot', () => {
  it('解出的速度會落在目標附近', () => {
    const target = vec2(1, 8);
    const vel = solveShot(vec3(0, -11, 1), target, 22, params.ball);
    const p = landingPoint({ pos: vec3(0, -11, 1), vel }, params.ball);
    expect(p?.x).toBeCloseTo(1, 1);
    expect(p?.y).toBeCloseTo(8, 1);
  });
});
