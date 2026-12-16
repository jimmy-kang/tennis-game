import { describe, expect, it } from 'vitest';
import { DEFAULT_PARAMS } from './params';
import { createPlayer, stepPlayer, type Player } from './player';
import { DT } from './time';
import { length2, vec2, type Vec2 } from './vector';

const params = DEFAULT_PARAMS.player;

const hold = (player: Player, move: Vec2, frames: number): Player => {
  let p = player;
  for (let i = 0; i < frames; i += 1) p = stepPlayer(p, move, DT, params);
  return p;
};

describe('球員移動', () => {
  it('一直按著方向鍵，速度會到達上限但不會超過', () => {
    const p = hold(createPlayer('p1', 'near', vec2(0, -11)), vec2(1, 0), 30);
    expect(length2(p.vel)).toBeCloseTo(params.maxSpeed);
  });

  it('斜著走不會比較快', () => {
    const p = hold(createPlayer('p1', 'near', vec2(0, -11)), vec2(1, 1), 60);
    expect(length2(p.vel)).toBeLessThanOrEqual(params.maxSpeed + 1e-9);
  });

  it('有加速度：第一幀不會直接到最高速度', () => {
    const p = hold(createPlayer('p1', 'near', vec2(0, -11)), vec2(1, 0), 1);
    expect(length2(p.vel)).toBeCloseTo(params.acceleration * DT);
  });

  it('放開方向鍵會減速停下', () => {
    const moving = hold(createPlayer('p1', 'near', vec2(0, -11)), vec2(1, 0), 60);
    expect(length2(hold(moving, vec2(0, 0), 60).vel)).toBe(0);
  });

  it('近端球員不能越過球網', () => {
    const p = hold(createPlayer('p1', 'near', vec2(0, -3)), vec2(0, 1), 300);
    expect(p.pos.y).toBeLessThan(0);
    expect(p.pos.y).toBeCloseTo(-params.netGap);
    expect(p.vel.y).toBe(0);
  });

  it('遠端球員不能越過球網', () => {
    const p = hold(createPlayer('p2', 'far', vec2(0, 3)), vec2(0, -1), 300);
    expect(p.pos.y).toBeGreaterThan(0);
  });

  it('不能跑出場邊太遠', () => {
    const p = hold(createPlayer('p1', 'near', vec2(0, -11)), vec2(-1, -1), 600);
    expect(p.pos.x).toBeGreaterThanOrEqual(-(4.115 + params.sideRoom) - 1e-9);
    expect(p.pos.y).toBeGreaterThanOrEqual(-(11.885 + params.backRoom) - 1e-9);
  });

  it('揮拍時可以用 speedFactor 放慢', () => {
    let p = createPlayer('p1', 'near', vec2(0, -11));
    for (let i = 0; i < 120; i += 1) p = stepPlayer(p, vec2(1, 0), DT, params, 0.5);
    expect(length2(p.vel)).toBeCloseTo(params.maxSpeed * 0.5);
  });
});
