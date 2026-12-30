// 用色塊畫出球場和球。只負責顯示，不做任何規則判斷（架構原則 7）

import type { GameObjects } from 'phaser';
import {
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
  SERVICE_LINE_DISTANCE,
  type Player,
  type Side,
  type Vec3,
} from '@tennis/core';
import { COLORS } from './colors';
import { ballToScreen, groundToScreen, metersToPixels } from './projection';

const LINE_WIDTH = 2;
/** 網柱在單打邊線外 0.914m */
const NET_POST_OUTSIDE = 0.914;

const line = (g: GameObjects.Graphics, x1: number, y1: number, x2: number, y2: number) => {
  const a = groundToScreen(x1, y1);
  const b = groundToScreen(x2, y2);
  g.lineBetween(a.x, a.y, b.x, b.y);
};

/** 畫出單打球場：場地、邊線、底線、發球線、中線、中心標記、球網 */
export const drawCourt = (g: GameObjects.Graphics): void => {
  const w = COURT_HALF_WIDTH;
  const l = COURT_HALF_LENGTH;
  const s = SERVICE_LINE_DISTANCE;
  // 場地底色延伸到底線後，球員退到底線後面時還在場地上
  const topLeft = groundToScreen(-w - 2, l + 4);
  g.fillStyle(COLORS.court);
  g.fillRect(topLeft.x, topLeft.y, metersToPixels(2 * w + 4), metersToPixels(2 * l + 8));

  g.lineStyle(LINE_WIDTH, COLORS.line);
  line(g, -w, -l, w, -l);
  line(g, -w, l, w, l);
  line(g, -w, -l, -w, l);
  line(g, w, -l, w, l);
  line(g, -w, -s, w, -s);
  line(g, -w, s, w, s);
  line(g, 0, -s, 0, s);
  line(g, 0, -l, 0, -l + 0.3);
  line(g, 0, l, 0, l - 0.3);

  const netHalf = w + NET_POST_OUTSIDE;
  g.lineStyle(6, COLORS.netShadow, 0.5);
  line(g, -netHalf, -0.15, netHalf, -0.15);
  g.lineStyle(4, COLORS.net);
  line(g, -netHalf, 0, netHalf, 0);
};

/** 畫出球和影子 */
export const drawBall = (g: GameObjects.Graphics, pos: Vec3): void => {
  const { shadow, ball, radius } = ballToScreen(pos);
  g.fillStyle(COLORS.shadow, 0.35);
  g.fillEllipse(shadow.x, shadow.y, radius * 2, radius * 1.2);
  g.fillStyle(COLORS.ball);
  g.fillCircle(ball.x, ball.y, radius);
};

const PLAYER_RADIUS = 0.45;
const RACKET_DISTANCE = 0.9;

/**
 * 球拍的角度（畫面座標，0 是右邊、90 度是下面）。
 * 近端球員面向畫面上方：平常拍子在右手邊，揮拍時從右後方經過身體前面揮到左前方。
 * 遠端球員面向畫面下方，角度轉 180 度。
 */
export const racketAngle = (side: Side, progress: number | null): number => {
  const near = progress === null ? 0 : 45 - 195 * progress;
  return side === 'near' ? near : near + 180;
};

/** 畫出球員：身體、碰得到球的範圍、球拍 */
export const drawPlayer = (
  g: GameObjects.Graphics,
  player: Player,
  color: number,
  progress: number | null,
  reach: number,
): void => {
  const c = groundToScreen(player.pos.x, player.pos.y);
  g.lineStyle(1, color, 0.35);
  g.strokeCircle(c.x, c.y, metersToPixels(reach));

  const angle = (racketAngle(player.side, progress) * Math.PI) / 180;
  const head = {
    x: c.x + Math.cos(angle) * metersToPixels(RACKET_DISTANCE),
    y: c.y + Math.sin(angle) * metersToPixels(RACKET_DISTANCE),
  };
  g.lineStyle(3, COLORS.racket);
  g.lineBetween(c.x, c.y, head.x, head.y);
  g.fillStyle(COLORS.racket, progress === null ? 0.6 : 1);
  g.fillCircle(head.x, head.y, 5);

  g.fillStyle(color);
  g.fillCircle(c.x, c.y, metersToPixels(PLAYER_RADIUS));
};

/** 畫出落點標記，越舊越淡；age 是 0（剛落地）到 1（消失） */
export const drawBounceMark = (
  g: GameObjects.Graphics,
  x: number,
  y: number,
  age: number,
): void => {
  const p = groundToScreen(x, y);
  g.lineStyle(2, COLORS.line, 0.8 * (1 - age));
  g.strokeEllipse(p.x, p.y, 14 + 10 * age, 8 + 6 * age);
};
