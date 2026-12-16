// 球員移動，見 tasks.md 1.8

import { COURT_HALF_LENGTH, COURT_HALF_WIDTH, type Side } from './court';
import type { PlayerId } from './hit';
import { clamp } from './math';
import type { PlayerParams } from './params';
import { add2, length2, normalize2, scale2, sub2, vec2, type Vec2 } from './vector';

export type Player = Readonly<{
  id: PlayerId;
  side: Side;
  pos: Vec2;
  vel: Vec2;
}>;

export const createPlayer = (id: PlayerId, side: Side, pos: Vec2): Player => ({
  id,
  side,
  pos,
  vel: vec2(0, 0),
});

/** 球員可以移動的範圍：自己的半場，加上邊線和底線外的空間，不能跑過球網 */
export const movementBounds = (side: Side, params: PlayerParams) => {
  const maxX = COURT_HALF_WIDTH + params.sideRoom;
  const far = COURT_HALF_LENGTH + params.backRoom;
  return side === 'near'
    ? { minX: -maxX, maxX, minY: -far, maxY: -params.netGap }
    : { minX: -maxX, maxX, minY: params.netGap, maxY: far };
};

/**
 * 依移動指令更新球員 dt 秒。
 * move 是方向，長度超過 1 時會縮成 1；speedFactor 用來在揮拍時放慢移動。
 */
export const stepPlayer = (
  player: Player,
  move: Vec2,
  dt: number,
  params: PlayerParams,
  speedFactor = 1,
): Player => {
  const input = length2(move) > 1 ? normalize2(move) : move;
  const targetVel = scale2(input, params.maxSpeed * speedFactor);
  const dv = sub2(targetVel, player.vel);
  const maxChange = params.acceleration * dt;
  let vel =
    length2(dv) > maxChange ? add2(player.vel, scale2(normalize2(dv), maxChange)) : targetVel;

  const next = add2(player.pos, scale2(vel, dt));
  const b = movementBounds(player.side, params);
  const pos = vec2(clamp(next.x, b.minX, b.maxX), clamp(next.y, b.minY, b.maxY));
  // 撞到邊界時，那個方向的速度歸零
  vel = vec2(pos.x === next.x ? vel.x : 0, pos.y === next.y ? vel.y : 0);
  return { ...player, pos, vel };
};
