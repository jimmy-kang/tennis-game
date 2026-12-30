// 擊球模型，見 docs/spec/gameplay.md 的擊球
//
// 擊球是獨立的事件（架構原則 4）：applyHit 只依擊球事件、球和亂數狀態計算結果，
// 線上對戰時傳送的就是 HitEvent。MVP 先只做平擊，其他球種在 1.11 加入。

import { stepBall, type Ball } from './ball';
import { forwardSign, netHeightAt, sideOf } from './court';
import { clamp } from './math';
import type { BallParams, GameParams, HitParams } from './params';
import { nextRandom, type RngState } from './random';
import { DT } from './time';
import { dot2, normalize2, sub2, vec2, vec3, type Vec2, type Vec3 } from './vector';

export type PlayerId = 'p1' | 'p2';

/** 擊球種類；MVP 只有平擊 */
export type ShotType = 'flat';

/** 瞄準方向，兩個值都在 -1 到 1 之間 */
export type Aim = Readonly<{
  /** 左右：-1 是 -x（畫面左邊），1 是 +x（畫面右邊） */
  x: number;
  /** 深淺：-1 是淺（靠近球網），1 是深（靠近底線） */
  depth: number;
}>;

export type HitEvent = Readonly<{
  /** 擊球發生在第幾幀 */
  frame: number;
  playerId: PlayerId;
  /** 擊球球員的位置 */
  position: Vec2;
  shotType: ShotType;
  aim: Aim;
  /**
   * 時機：和最佳時機相差幾幀。
   * 正的是按得太早（揮拍已經過了最佳點才碰到球），負的是按得太晚
   */
  timing: number;
}>;

export type TimingQuality = 'perfect' | 'good' | 'poor';

export const timingQuality = (timing: number, params: HitParams): TimingQuality => {
  const off = Math.abs(timing);
  if (off <= params.perfectWindow) return 'perfect';
  if (off <= params.goodWindow) return 'good';
  return 'poor';
};

const MAX_FLIGHT_FRAMES = 600;

/** 模擬球的飛行，回傳第一次落地的位置；10 秒內沒落地回傳 undefined */
export const landingPoint = (ball: Ball, params: BallParams): Vec2 | undefined => {
  let b = ball;
  for (let i = 0; i < MAX_FLIGHT_FRAMES; i += 1) {
    const r = stepBall(b, DT, params);
    if (r.bounce) return r.bounce;
    b = r.ball;
  }
  return undefined;
};

/**
 * 球飛過球網（y = 0）時比那個位置的球網高多少（m）。
 * 負的代表掛網；在過網前就落地回傳 -Infinity。
 */
export const netClearance = (ball: Ball, params: BallParams): number => {
  const startSide = Math.sign(ball.pos.y);
  if (startSide === 0) return ball.pos.z - netHeightAt(ball.pos.x);
  let b = ball;
  for (let i = 0; i < MAX_FLIGHT_FRAMES; i += 1) {
    const r = stepBall(b, DT, params);
    if (r.bounce && Math.sign(r.bounce.y) === startSide) return -Infinity;
    if (Math.sign(r.ball.pos.y) !== startSide) {
      // 內插出 y = 0 時的高度
      const t = b.pos.y / (b.pos.y - r.ball.pos.y);
      const x = b.pos.x + (r.ball.pos.x - b.pos.x) * t;
      return b.pos.z + (r.ball.pos.z - b.pos.z) * t - netHeightAt(x);
    }
    b = r.ball;
  }
  return -Infinity;
};

/**
 * 從 from 用水平速度 speed 打向 target，找出要多大的垂直速度才會剛好落在 target。
 * 考慮空氣阻力，所以用模擬加二分搜尋，不用公式。
 */
export const solveShot = (from: Vec3, target: Vec2, speed: number, params: BallParams): Vec3 => {
  const from2 = vec2(from.x, from.y);
  const dir = normalize2(sub2(target, from2));
  const targetDistance = dot2(sub2(target, from2), dir);
  const distanceFor = (vz: number): number => {
    const p = landingPoint({ pos: from, vel: vec3(dir.x * speed, dir.y * speed, vz) }, params);
    return p ? dot2(sub2(p, from2), dir) : Infinity;
  };

  let lo = -10;
  let hi = 20;
  for (let i = 0; i < 30; i += 1) {
    const mid = (lo + hi) / 2;
    if (distanceFor(mid) < targetDistance) lo = mid;
    else hi = mid;
  }
  return vec3(dir.x * speed, dir.y * speed, (lo + hi) / 2);
};

export type HitResult = Readonly<{
  ball: Ball;
  rng: RngState;
  quality: TimingQuality;
  /** 瞄準的落點（含誤差），除錯和 AI 用 */
  target: Vec2;
}>;

/** 依擊球事件計算球被打出去之後的速度 */
export const applyHit = (
  ball: Ball,
  hit: HitEvent,
  rng: RngState,
  params: GameParams,
): HitResult => {
  const hp = params.hit;
  const forward = forwardSign(sideOf(hit.position) ?? 'near');
  const quality = timingQuality(hit.timing, hp);
  const power = { perfect: hp.perfectPower, good: hp.goodPower, poor: hp.poorPower }[quality];
  const spread = { perfect: hp.perfectSpread, good: hp.goodSpread, poor: hp.poorSpread }[quality];

  // 每次擊球都固定取三個亂數，結果才容易重現
  const r1 = nextRandom(rng);
  const r2 = nextRandom(r1.state);
  const r3 = nextRandom(r2.state);

  const aimX = clamp(hit.aim.x, -1, 1);
  const aimDepth = clamp(hit.aim.depth, -1, 1);
  const depth =
    aimDepth < 0
      ? hp.depthMiddle + aimDepth * (hp.depthMiddle - hp.depthShort)
      : hp.depthMiddle + aimDepth * (hp.depthDeep - hp.depthMiddle);
  // 太早把球拉向擊球者的左手邊，太晚推向右手邊（近端的左手邊是 -x，遠端是 +x）
  const lateral = -forward * hit.timing * hp.timingLateral;
  const target = vec2(
    aimX * hp.aimWidth + lateral + (r1.value * 2 - 1) * spread,
    forward * (depth + (r2.value * 2 - 1) * spread),
  );

  let speed = hp.speed * power;
  let vel = solveShot(ball.pos, target, speed, params.ball);
  if (quality === 'poor') {
    vel = vec3(vel.x, vel.y, vel.z - r3.value * hp.poorNetError);
  } else {
    // 低的球用同樣的球速會掛網：降低球速、讓球路變高，直到能安全過網
    for (let i = 0; i < 8; i += 1) {
      if (netClearance({ pos: ball.pos, vel }, params.ball) >= hp.netMargin) break;
      speed *= 0.9;
      vel = solveShot(ball.pos, target, speed, params.ball);
    }
  }

  return { ball: { pos: ball.pos, vel }, rng: r3.state, quality, target };
};
