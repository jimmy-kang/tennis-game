import { describe, expect, it } from 'vitest';
import {
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
  COURT_LENGTH,
  COURT_WIDTH,
  NET_HEIGHT_CENTER,
  NET_HEIGHT_POST,
  NET_POST_X,
  SERVICE_LINE_DISTANCE,
  forwardSign,
  halfCourt,
  isInside,
  netHeightAt,
  opposite,
  serviceBox,
  sideOf,
} from './court';
import { vec2 } from './vector';

describe('球場尺寸（ITF 單打規格）', () => {
  it('寬 8.23m、長 23.77m、發球區深 6.40m、球網中央高 0.914m', () => {
    expect(COURT_WIDTH).toBe(8.23);
    expect(COURT_LENGTH).toBe(23.77);
    expect(SERVICE_LINE_DISTANCE).toBe(6.4);
    expect(NET_HEIGHT_CENTER).toBe(0.914);
  });

  it('半場尺寸是全場的一半', () => {
    expect(COURT_HALF_WIDTH).toBeCloseTo(4.115);
    expect(COURT_HALF_LENGTH).toBeCloseTo(11.885);
  });

  it('發球線在球網和底線之間', () => {
    expect(SERVICE_LINE_DISTANCE).toBeGreaterThan(0);
    expect(SERVICE_LINE_DISTANCE).toBeLessThan(COURT_HALF_LENGTH);
  });
});

describe('場地的兩邊', () => {
  it('y < 0 是近端，y > 0 是遠端，網子正下方不屬於任何一邊', () => {
    expect(sideOf(vec2(0, -1))).toBe('near');
    expect(sideOf(vec2(0, 1))).toBe('far');
    expect(sideOf(vec2(3, 0))).toBeUndefined();
  });

  it('opposite 回傳另一邊', () => {
    expect(opposite('near')).toBe('far');
    expect(opposite('far')).toBe('near');
  });

  it('往對手的方向：近端往 +y，遠端往 -y', () => {
    expect(forwardSign('near')).toBe(1);
    expect(forwardSign('far')).toBe(-1);
  });
});

describe('界內判定的範圍', () => {
  it('半場內的點算界內，另一邊的點不算', () => {
    expect(isInside(vec2(0, -5), halfCourt('near'))).toBe(true);
    expect(isInside(vec2(0, 5), halfCourt('near'))).toBe(false);
    expect(isInside(vec2(0, 5), halfCourt('far'))).toBe(true);
  });

  it('壓線算界內：底線、邊線、角落', () => {
    const far = halfCourt('far');
    expect(isInside(vec2(0, COURT_HALF_LENGTH), far)).toBe(true);
    expect(isInside(vec2(COURT_HALF_WIDTH, 3), far)).toBe(true);
    expect(isInside(vec2(-COURT_HALF_WIDTH, COURT_HALF_LENGTH), far)).toBe(true);
  });

  it('超出線一點點就是界外', () => {
    const far = halfCourt('far');
    expect(isInside(vec2(0, COURT_HALF_LENGTH + 0.001), far)).toBe(false);
    expect(isInside(vec2(COURT_HALF_WIDTH + 0.001, 3), far)).toBe(false);
  });
});

describe('發球區', () => {
  it('近端：Deuce 區在 +x（面向 +y 時的右手邊），Ad 區在 -x', () => {
    expect(isInside(vec2(2, -3), serviceBox('near', 'deuce'))).toBe(true);
    expect(isInside(vec2(-2, -3), serviceBox('near', 'ad'))).toBe(true);
    expect(isInside(vec2(-2, -3), serviceBox('near', 'deuce'))).toBe(false);
  });

  it('遠端：Deuce 區在 -x（面向 -y 時的右手邊），Ad 區在 +x', () => {
    expect(isInside(vec2(-2, 3), serviceBox('far', 'deuce'))).toBe(true);
    expect(isInside(vec2(2, 3), serviceBox('far', 'ad'))).toBe(true);
    expect(isInside(vec2(2, 3), serviceBox('far', 'deuce'))).toBe(false);
  });

  it('發球要打對角：近端從 Deuce 側（+x）發球，落點在遠端 Deuce 區（-x）', () => {
    const target = serviceBox('far', 'deuce');
    expect(target.maxX).toBeLessThanOrEqual(0);
    expect(target.minY).toBe(0);
  });

  it('發球線和中線壓線算界內，超過發球線是界外', () => {
    const box = serviceBox('far', 'ad');
    expect(isInside(vec2(2, SERVICE_LINE_DISTANCE), box)).toBe(true);
    expect(isInside(vec2(0, 3), box)).toBe(true);
    expect(isInside(vec2(2, SERVICE_LINE_DISTANCE + 0.01), box)).toBe(false);
  });

  it('發球區不超出單打邊線', () => {
    for (const side of ['near', 'far'] as const) {
      for (const court of ['deuce', 'ad'] as const) {
        const box = serviceBox(side, court);
        expect(box.minX).toBeGreaterThanOrEqual(-COURT_HALF_WIDTH);
        expect(box.maxX).toBeLessThanOrEqual(COURT_HALF_WIDTH);
        expect(box.maxY - box.minY).toBeCloseTo(SERVICE_LINE_DISTANCE);
      }
    }
  });
});

describe('球網高度', () => {
  it('中央 0.914m，單打支柱 1.07m，左右對稱', () => {
    expect(netHeightAt(0)).toBe(NET_HEIGHT_CENTER);
    expect(netHeightAt(NET_POST_X)).toBeCloseTo(NET_HEIGHT_POST);
    expect(netHeightAt(-2)).toBe(netHeightAt(2));
    expect(netHeightAt(2)).toBeGreaterThan(NET_HEIGHT_CENTER);
    expect(netHeightAt(2)).toBeLessThan(NET_HEIGHT_POST);
  });

  it('支柱在單打邊線外 0.914m，外面沒有球網', () => {
    expect(NET_POST_X).toBeCloseTo(COURT_HALF_WIDTH + 0.914);
    expect(netHeightAt(NET_POST_X + 0.01)).toBe(0);
  });
});
