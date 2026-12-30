// 碰撞和界內判定，見 docs/spec/gameplay.md 的規則判定
//
// - 球網：過網時比球網低就掛網；只高一點點（netCordBand 以內）算擦網，球還是會過去
// - 界內：壓線算界內（court.ts 的 isInside）
// 球當成一個點，和 ball.ts 一樣。

import { stepBall, type Ball } from './ball';
import {
  NET_POST_X,
  halfCourt,
  isInside,
  netHeightAt,
  serviceBox,
  type ServiceCourt,
  type Side,
} from './court';
import type { BallParams } from './params';
import { vec3, type Vec2 } from './vector';

/** 碰到球網的方式：擦網過去，或掛網 */
export type NetContact = 'cord' | 'net';

export type CourtStepResult = Readonly<{
  ball: Ball;
  /** 這一幀落地的位置；沒有落地是 undefined */
  bounce: Vec2 | undefined;
  /** 這一幀碰到球網；沒碰到是 undefined */
  net: NetContact | undefined;
}>;

/** 掛網後，球停在球網前面多遠（m），才不會再穿過去 */
const NET_STOP_GAP = 0.02;

/** 在球場上前進 dt 秒：球的物理，加上球網的碰撞 */
export const stepBallInCourt = (ball: Ball, dt: number, params: BallParams): CourtStepResult => {
  const r = stepBall(ball, dt, params);
  const from = ball.pos;
  const to = r.ball.pos;
  const fromSide = Math.sign(from.y);
  // 沒有越過 y = 0（或本來就在網子正下方），不會碰到球網
  if (fromSide === 0 || Math.sign(to.y) === fromSide) return { ...r, net: undefined };

  // 內插出越過球網那一刻的位置
  const t = from.y / (from.y - to.y);
  const x = from.x + (to.x - from.x) * t;
  const z = from.z + (to.z - from.z) * t;
  if (Math.abs(x) > NET_POST_X) return { ...r, net: undefined };

  const clearance = z - netHeightAt(x);
  const { vel } = r.ball;

  if (clearance < 0) {
    // 掛網：球停在擊球者這一邊的網前，往回彈一點後掉下去
    return {
      ball: {
        pos: vec3(x, fromSide * NET_STOP_GAP, Math.max(0, z)),
        vel: vec3(vel.x * params.netDamping, -vel.y * params.netDamping, Math.min(0, vel.z)),
      },
      bounce: undefined,
      net: 'net',
    };
  }

  if (clearance < params.netCordBand) {
    // 擦網：球還是過去，但變慢、往上彈
    const k = params.netCordDamping;
    return {
      ball: {
        pos: to,
        vel: vec3(vel.x * k, vel.y * k, Math.max(0, vel.z) + params.netCordLift),
      },
      bounce: r.bounce,
      net: 'cord',
    };
  }

  return { ...r, net: undefined };
};

/** 對打時的落點是否在 side 這一邊的單打場地內，壓線算界內 */
export const isLandingIn = (bounce: Vec2, side: Side): boolean => isInside(bounce, halfCourt(side));

/**
 * 發球的落點是否在接發球者 receiverSide 的 court 發球區內，壓線算界內。
 * 發球打對角：從自己的 Deuce 側發球，要落在對方的 Deuce 區（court.ts 的 serviceBox）。
 */
export const isServeIn = (bounce: Vec2, receiverSide: Side, court: ServiceCourt): boolean =>
  isInside(bounce, serviceBox(receiverSide, court));
