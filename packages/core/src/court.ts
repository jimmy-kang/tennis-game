// 球場的座標系統和尺寸，見 docs/spec/gameplay.md 的座標系統
//
// - 單位：公尺；原點在球網中點的地面上
// - x：左右，正的是畫面右邊
// - y：前後，正的是遠端場地（畫面上方），負的是近端場地（畫面下方）
// - z：高度，地面是 0

import type { Vec2 } from './vector';

/** 單打場地寬度 */
export const COURT_WIDTH = 8.23;
/** 場地長度（底線到底線） */
export const COURT_LENGTH = 23.77;
export const COURT_HALF_WIDTH = COURT_WIDTH / 2;
/** 球網到底線的距離 */
export const COURT_HALF_LENGTH = COURT_LENGTH / 2;
/** 發球線到球網的距離（發球區的深度） */
export const SERVICE_LINE_DISTANCE = 6.4;
/** 球網中央的高度 */
export const NET_HEIGHT_CENTER = 0.914;

/** 場地的哪一邊：近端（y < 0）或遠端（y > 0） */
export type Side = 'near' | 'far';

/** 發球區：Deuce 區是接發球者的右手邊，Ad 區是左手邊 */
export type ServiceCourt = 'deuce' | 'ad';

/** 地面上的長方形範圍，邊界上的點算在範圍內（壓線算界內） */
export type Rect = Readonly<{ minX: number; maxX: number; minY: number; maxY: number }>;

export const opposite = (side: Side): Side => (side === 'near' ? 'far' : 'near');

/** 這一邊的球員「往對手的方向」：近端往 +y，遠端往 -y */
export const forwardSign = (side: Side): 1 | -1 => (side === 'near' ? 1 : -1);

/** 這個位置在哪一邊；剛好在球網正下方（y = 0）時回傳 undefined */
export const sideOf = (p: Vec2): Side | undefined => {
  if (p.y < 0) return 'near';
  if (p.y > 0) return 'far';
  return undefined;
};

/** 單打的一個半場 */
export const halfCourt = (side: Side): Rect =>
  side === 'near'
    ? { minX: -COURT_HALF_WIDTH, maxX: COURT_HALF_WIDTH, minY: -COURT_HALF_LENGTH, maxY: 0 }
    : { minX: -COURT_HALF_WIDTH, maxX: COURT_HALF_WIDTH, minY: 0, maxY: COURT_HALF_LENGTH };

/**
 * side 這一邊的發球區。
 * 球員面向球網時，右手邊是 Deuce 區：近端面向 +y，右手邊是 +x；遠端面向 -y，右手邊是 -x。
 */
export const serviceBox = (side: Side, court: ServiceCourt): Rect => {
  const rightIsPositiveX = side === 'near';
  const positiveX = (court === 'deuce') === rightIsPositiveX;
  const [minX, maxX] = positiveX ? [0, COURT_HALF_WIDTH] : [-COURT_HALF_WIDTH, 0];
  const [minY, maxY] = side === 'near' ? [-SERVICE_LINE_DISTANCE, 0] : [0, SERVICE_LINE_DISTANCE];
  return { minX, maxX, minY, maxY };
};

/** p 是否在範圍內，壓線算界內 */
export const isInside = (p: Vec2, rect: Rect): boolean =>
  p.x >= rect.minX && p.x <= rect.maxX && p.y >= rect.minY && p.y <= rect.maxY;
