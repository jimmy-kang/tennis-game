import { describe, expect, it } from 'vitest';
import { stepBall, type Ball } from './ball';
import { DEFAULT_PARAMS } from './params';
import { DT } from './time';
import { vec3 } from './vector';

const params = DEFAULT_PARAMS.ball;

const run = (ball: Ball, frames: number): Ball => {
  let b = ball;
  for (let i = 0; i < frames; i += 1) b = stepBall(b, DT, params).ball;
  return b;
};

describe('球的物理', () => {
  it('從固定高度落下會反彈，而且彈得比原本低', () => {
    let ball: Ball = { pos: vec3(0, 0, 2), vel: vec3(0, 0, 0) };
    let bounced = false;
    let maxAfter = 0;
    for (let i = 0; i < 240; i += 1) {
      const r = stepBall(ball, DT, params);
      ball = r.ball;
      if (r.bounce) {
        if (bounced) break;
        bounced = true;
      }
      if (bounced) maxAfter = Math.max(maxAfter, ball.pos.z);
    }
    expect(bounced).toBe(true);
    expect(maxAfter).toBeGreaterThan(0.3);
    expect(maxAfter).toBeLessThan(2);
  });

  it('同樣的初始狀態跑 600 幀，結果完全相同', () => {
    const start: Ball = { pos: vec3(1, -11, 1), vel: vec3(-2, 25, 3) };
    expect(run(start, 600)).toEqual(run(start, 600));
  });

  it('空氣阻力讓球變慢', () => {
    const start: Ball = { pos: vec3(0, 0, 50), vel: vec3(0, 30, 0) };
    expect(run(start, 30).vel.y).toBeLessThan(30);
  });

  it('落地的位置用內插計算，在兩幀的位置之間', () => {
    let ball: Ball = { pos: vec3(0, -10, 1), vel: vec3(0, 20, 0) };
    for (let i = 0; i < 120; i += 1) {
      const before = ball;
      const r = stepBall(ball, DT, params);
      ball = r.ball;
      if (r.bounce) {
        expect(r.bounce.y).toBeGreaterThanOrEqual(before.pos.y);
        expect(r.bounce.y).toBeLessThanOrEqual(ball.pos.y);
        return;
      }
    }
    throw new Error('球沒有落地');
  });

  it('彈到很低之後會停在地上滾，最後停下來', () => {
    const end = run({ pos: vec3(0, 0, 1), vel: vec3(0, 3, 0) }, 60 * 20);
    expect(end.pos.z).toBe(0);
    expect(end.vel.z).toBe(0);
    expect(Math.hypot(end.vel.x, end.vel.y)).toBeLessThan(0.01);
  });
});
