import { DEFAULT_PARAMS, createMatch, createRally, feedBall } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import {
  PARAM_GROUPS,
  PARAM_RANGES,
  createDebugStats,
  createTunableParams,
  describeChangedParams,
  resetParams,
  updateDebugStats,
} from './tunable';

describe('調參數', () => {
  it('複製一份參數，修改時不會改到預設值', () => {
    const params = createTunableParams();
    expect(params).toEqual(DEFAULT_PARAMS);
    params.hit.speed = 40;
    expect(DEFAULT_PARAMS.hit.speed).not.toBe(40);
  });

  it('改回預設值時，還是同一個物件', () => {
    const params = createTunableParams();
    const hit = params.hit;
    params.hit.speed = 40;
    params.player.maxSpeed = 2;
    resetParams(params);
    expect(params).toEqual(DEFAULT_PARAMS);
    expect(params.hit).toBe(hit);
  });

  it('每個參數都有滑桿範圍，而且預設值在範圍內', () => {
    expect([...PARAM_GROUPS].sort()).toEqual(Object.keys(DEFAULT_PARAMS).sort());
    for (const group of PARAM_GROUPS) {
      const ranges: Record<string, { min: number; max: number }> = PARAM_RANGES[group];
      for (const [key, value] of Object.entries(DEFAULT_PARAMS[group])) {
        const r = ranges[key];
        expect(r, `${group}.${key}`).toBeDefined();
        expect(value, `${group}.${key}`).toBeGreaterThanOrEqual(r?.min ?? Infinity);
        expect(value, `${group}.${key}`).toBeLessThanOrEqual(r?.max ?? -Infinity);
      }
    }
  });

  it('顯示 core 的狀態', () => {
    const stats = createDebugStats();
    updateDebugStats(stats, createRally(), 59.6);
    expect(stats).toMatchObject({ fps: 60, frame: 0, ball: '-', ballSpeed: 0, lastHitter: '-' });
    expect(stats.p1).toBe('0.00, -12.50');

    const fed = feedBall(createRally(), 'p1', DEFAULT_PARAMS).state;
    updateDebugStats(stats, fed, 60);
    expect(stats.ball.split(', ')).toHaveLength(3);
    expect(stats.ballSpeed).toBeGreaterThan(10);
    expect(stats.lastHitter).toBe('feeder');
  });

  it('比賽時也顯示比賽階段和比分', () => {
    const stats = createDebugStats();
    const match = createMatch();
    updateDebugStats(stats, match.rally, 60, match);
    expect(stats.phase).toBe('serveReady(1)');
    expect(stats.score).toBe('0-0 · games 0-0 · p1 serves');
  });

  it('列出和預設值不同的參數，方便貼回 params.ts', () => {
    const params = createTunableParams();
    expect(describeChangedParams(params)).toBe('');
    params.hit.speed = 28;
    params.ai.timingJitter = 4.5;
    expect(describeChangedParams(params)).toBe(
      `hit.speed: ${DEFAULT_PARAMS.hit.speed} → 28\nai.timingJitter: ${DEFAULT_PARAMS.ai.timingJitter} → 4.5`,
    );
  });
});
