// 遊戲座標（公尺）和畫面座標（像素）的換算，見 docs/spec/gameplay.md 的畫面、座標系統
//
// 2.5D 俯視角：球場畫在平面上，遠端（+y）在畫面上方。
// 球的高度 z 讓球往畫面上方移動，影子留在地面上，用影子和球的距離表現離地多高。

import type { Vec3 } from '@tennis/core';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';

/** 一公尺是幾個像素 */
export const PIXELS_PER_METER = 22;
/** 球的半徑（像素）：在地面上的大小，以及每公尺高度增加多少 */
export const BALL_RADIUS = 5;
export const BALL_RADIUS_PER_METER = 0.8;

export type ScreenPoint = Readonly<{ x: number; y: number }>;

/** 地面上的點（x, y）在畫面上的位置；球場中央在畫面中央 */
export const groundToScreen = (x: number, y: number): ScreenPoint => ({
  x: GAME_WIDTH / 2 + x * PIXELS_PER_METER,
  y: GAME_HEIGHT / 2 - y * PIXELS_PER_METER,
});

/** 公尺換成像素 */
export const metersToPixels = (meters: number): number => meters * PIXELS_PER_METER;

/** 球和影子在畫面上的位置，以及球的半徑 */
export const ballToScreen = (pos: Vec3) => {
  const shadow = groundToScreen(pos.x, pos.y);
  return {
    shadow,
    ball: { x: shadow.x, y: shadow.y - pos.z * PIXELS_PER_METER },
    radius: BALL_RADIUS + pos.z * BALL_RADIUS_PER_METER,
  };
};
