// 球的物理，見 docs/spec/gameplay.md 的球的物理
//
// MVP 先不做旋轉（1.9）。球當成一個點，z = 0 代表碰到地面。

import type { BallParams } from './params';
import { add3, length2, scale3, vec2, vec3, type Vec2, type Vec3 } from './vector';

export type Ball = Readonly<{
  /** 位置（m） */
  pos: Vec3;
  /** 速度（m/s） */
  vel: Vec3;
}>;

export type BallStepResult = Readonly<{
  ball: Ball;
  /** 這一幀落地（反彈或開始滾）的位置；沒有落地是 undefined */
  bounce: Vec2 | undefined;
}>;

/** 球是否已經停在地上滾 */
export const isRolling = (ball: Ball): boolean => ball.pos.z <= 0 && ball.vel.z === 0;

/** 球前進 dt 秒：重力、空氣阻力、落地反彈 */
export const stepBall = (ball: Ball, dt: number, params: BallParams): BallStepResult => {
  const { pos, vel } = ball;

  if (isRolling(ball)) {
    const keep = Math.max(0, 1 - params.rollingFriction * dt);
    const rollVel = vec3(vel.x * keep, vel.y * keep, 0);
    return {
      ball: { pos: vec3(pos.x + rollVel.x * dt, pos.y + rollVel.y * dt, 0), vel: rollVel },
      bounce: undefined,
    };
  }

  // 空氣阻力和速度平方成正比，方向和速度相反
  const speed = Math.hypot(vel.x, vel.y, vel.z);
  const acc = vec3(
    -params.drag * speed * vel.x,
    -params.drag * speed * vel.y,
    -params.gravity - params.drag * speed * vel.z,
  );
  // semi-implicit Euler：先更新速度，再用新的速度更新位置
  const nextVel = add3(vel, scale3(acc, dt));
  const nextPos = add3(pos, scale3(nextVel, dt));

  if (nextPos.z > 0 || nextVel.z >= 0) {
    return {
      ball: { pos: vec3(nextPos.x, nextPos.y, Math.max(0, nextPos.z)), vel: nextVel },
      bounce: undefined,
    };
  }

  // 這一幀碰到地面：用內插找出落地的位置，界內判定才準
  const t = pos.z > 0 ? pos.z / (pos.z - nextPos.z) : 0;
  const bounce = vec2(pos.x + (nextPos.x - pos.x) * t, pos.y + (nextPos.y - pos.y) * t);
  const upSpeed = -nextVel.z * params.bounceRestitution;
  const hx = nextVel.x * params.bounceFriction;
  const hy = nextVel.y * params.bounceFriction;

  if (upSpeed < params.minBounceSpeed) {
    return { ball: { pos: vec3(nextPos.x, nextPos.y, 0), vel: vec3(hx, hy, 0) }, bounce };
  }
  return {
    ball: {
      pos: vec3(nextPos.x, nextPos.y, -nextPos.z * params.bounceRestitution),
      vel: vec3(hx, hy, upSpeed),
    },
    bounce,
  };
};

/** 球的水平速度（m/s） */
export const groundSpeed = (ball: Ball): number => length2(vec2(ball.vel.x, ball.vel.y));
