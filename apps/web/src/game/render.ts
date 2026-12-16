// 用色塊畫出球場和球。只負責顯示，不做任何規則判斷（架構原則 7）

import type { GameObjects } from 'phaser';
import {
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
  SERVICE_LINE_DISTANCE,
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
  const topLeft = groundToScreen(-w - 1.5, l + 2);
  g.fillStyle(COLORS.court);
  g.fillRect(topLeft.x, topLeft.y, metersToPixels(2 * w + 3), metersToPixels(2 * l + 4));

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
