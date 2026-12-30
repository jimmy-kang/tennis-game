import { describe, expect, it } from 'vitest';
import type { Ball } from './ball';
import { isLandingIn, isServeIn, stepBallInCourt, type NetContact } from './collision';
import { COURT_HALF_LENGTH, COURT_HALF_WIDTH, SERVICE_LINE_DISTANCE, netHeightAt } from './court';
import { DEFAULT_PARAMS } from './params';
import { DT } from './time';
import { vec2, vec3, type Vec2 } from './vector';

const params = DEFAULT_PARAMS.ball;

/** 在 x 的位置、高度 z，從 fromSide 那一邊貼近球網水平飛過去（下一幀就會越過 y = 0） */
const towardNet = (x: number, z: number, fromSide: 1 | -1 = -1): Ball => ({
  pos: vec3(x, fromSide * 0.1, z),
  vel: vec3(0, -fromSide * 20, 0),
});

/** 一直跑到球第一次落地或停下來，回傳碰網的情況和第一個落點 */
const fly = (start: Ball) => {
  let ball = start;
  let net: NetContact | undefined;
  let bounce: Vec2 | undefined;
  for (let i = 0; i < 600 && !bounce; i += 1) {
    const r = stepBallInCourt(ball, DT, params);
    ball = r.ball;
    net ??= r.net;
    bounce = r.bounce;
  }
  return { net, bounce, ball };
};

describe('球網碰撞', () => {
  it('比球網低就掛網：球留在擊球者這一邊，往回彈後落地', () => {
    const r = stepBallInCourt(towardNet(0, 0.8), DT, params);
    expect(r.net).toBe('net');
    expect(r.ball.pos.y).toBeLessThan(0);
    expect(r.ball.vel.y).toBeLessThan(0);
    const after = fly(r.ball);
    expect(after.net).toBeUndefined();
    expect(after.bounce?.y).toBeLessThan(0);
  });

  it('只比球網高一點點算擦網：球還是過去，變慢而且往上彈', () => {
    const start = towardNet(0, netHeightAt(0) + 0.02);
    const r = stepBallInCourt(start, DT, params);
    expect(r.net).toBe('cord');
    expect(r.ball.pos.y).toBeGreaterThan(0);
    expect(Math.abs(r.ball.vel.y)).toBeLessThan(Math.abs(start.vel.y) * 0.6);
    expect(r.ball.vel.z).toBeGreaterThan(0);
    expect(fly(r.ball).bounce?.y).toBeGreaterThan(0);
  });

  it('比球網高很多就乾淨地過網', () => {
    const r = stepBallInCourt(towardNet(0, 1.5), DT, params);
    expect(r.net).toBeUndefined();
    expect(r.ball.pos.y).toBeGreaterThan(0);
    expect(r.ball.vel.y).toBeCloseTo(20, 0);
  });

  it('從遠端打過來也一樣會掛網、擦網', () => {
    expect(stepBallInCourt(towardNet(1, 0.8, 1), DT, params).net).toBe('net');
    expect(stepBallInCourt(towardNet(1, netHeightAt(1) + 0.02, 1), DT, params).net).toBe('cord');
    expect(stepBallInCourt(towardNet(1, 0.8, 1), DT, params).ball.pos.y).toBeGreaterThan(0);
  });

  it('球網兩邊比中間高：同樣的高度，中間過得去，邊線附近會掛網', () => {
    expect(stepBallInCourt(towardNet(0, 1), DT, params).net).toBeUndefined();
    expect(stepBallInCourt(towardNet(COURT_HALF_WIDTH, 1), DT, params).net).toBe('net');
  });

  it('從支柱外面繞過去不會碰到球網', () => {
    expect(stepBallInCourt(towardNet(COURT_HALF_WIDTH + 1.5, 0.3), DT, params).net).toBeUndefined();
  });

  it('沒有越過球網的球不受影響', () => {
    const ball: Ball = { pos: vec3(0, -5, 0.5), vel: vec3(0, 10, 0) };
    expect(stepBallInCourt(ball, DT, params).net).toBeUndefined();
  });
});

describe('對打的界內判定', () => {
  const L = COURT_HALF_LENGTH;
  const W = COURT_HALF_WIDTH;

  it('壓線算界內：底線、邊線、角落', () => {
    expect(isLandingIn(vec2(0, L), 'far')).toBe(true);
    expect(isLandingIn(vec2(W, 5), 'far')).toBe(true);
    expect(isLandingIn(vec2(-W, L), 'far')).toBe(true);
    expect(isLandingIn(vec2(-W, -L), 'near')).toBe(true);
  });

  it('超出線一點點就是界外', () => {
    expect(isLandingIn(vec2(0, L + 0.01), 'far')).toBe(false);
    expect(isLandingIn(vec2(W + 0.01, 5), 'far')).toBe(false);
  });

  it('落在自己這一邊不算對方界內', () => {
    expect(isLandingIn(vec2(0, -5), 'far')).toBe(false);
  });
});

describe('發球的界內判定', () => {
  const S = SERVICE_LINE_DISTANCE;

  it('落在正確的發球區算界內，壓發球線和中線也算', () => {
    // 遠端的 Deuce 區在 -x
    expect(isServeIn(vec2(-2, 3), 'far', 'deuce')).toBe(true);
    expect(isServeIn(vec2(-2, S), 'far', 'deuce')).toBe(true);
    expect(isServeIn(vec2(0, 3), 'far', 'deuce')).toBe(true);
    // 近端的 Ad 區在 -x
    expect(isServeIn(vec2(-2, -3), 'near', 'ad')).toBe(true);
  });

  it('落在錯的發球區就是界外', () => {
    expect(isServeIn(vec2(2, 3), 'far', 'deuce')).toBe(false);
    expect(isServeIn(vec2(-2, 3), 'far', 'ad')).toBe(false);
    expect(isServeIn(vec2(-2, -3), 'far', 'deuce')).toBe(false);
  });

  it('超過發球線就是界外，即使還在單打場地內', () => {
    expect(isServeIn(vec2(-2, S + 0.01), 'far', 'deuce')).toBe(false);
    expect(isLandingIn(vec2(-2, S + 0.01), 'far')).toBe(true);
  });
});
