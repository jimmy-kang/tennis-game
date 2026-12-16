import { COURT_HALF_LENGTH, vec3 } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { PIXELS_PER_METER, ballToScreen, groundToScreen } from './projection';

describe('座標換算', () => {
  it('球場中央在畫面中央', () => {
    expect(groundToScreen(0, 0)).toEqual({ x: GAME_WIDTH / 2, y: GAME_HEIGHT / 2 });
  });

  it('+x 在畫面右邊，遠端（+y）在畫面上方', () => {
    expect(groundToScreen(1, 0).x).toBeGreaterThan(GAME_WIDTH / 2);
    expect(groundToScreen(0, 1).y).toBeLessThan(GAME_HEIGHT / 2);
  });

  it('整個球場都在畫面內', () => {
    expect(groundToScreen(0, COURT_HALF_LENGTH).y).toBeGreaterThan(0);
    expect(groundToScreen(0, -COURT_HALF_LENGTH).y).toBeLessThan(GAME_HEIGHT);
  });
});

describe('球和影子', () => {
  it('影子在球正下方的地面上，不受高度影響', () => {
    const { shadow } = ballToScreen(vec3(1.5, 4, 2));
    expect(shadow).toEqual(groundToScreen(1.5, 4));
  });

  it('球依高度往畫面上方移動', () => {
    const { shadow, ball } = ballToScreen(vec3(1.5, 4, 2));
    expect(ball.x).toBe(shadow.x);
    expect(shadow.y - ball.y).toBeCloseTo(2 * PIXELS_PER_METER);
  });

  it('球在地上時和影子重疊；越高畫得越大', () => {
    const ground = ballToScreen(vec3(0, 0, 0));
    expect(ground.ball).toEqual(ground.shadow);
    expect(ballToScreen(vec3(0, 0, 3)).radius).toBeGreaterThan(ground.radius);
  });
});
