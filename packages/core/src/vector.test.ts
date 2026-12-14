import { describe, expect, it } from 'vitest';
import {
  ZERO2,
  ZERO3,
  add2,
  add3,
  distance2,
  distance3,
  dot2,
  dot3,
  length2,
  length3,
  normalize2,
  normalize3,
  scale2,
  scale3,
  sub2,
  sub3,
  toGround,
  vec2,
  vec3,
} from './vector';

describe('Vec2', () => {
  it('加、減、乘以倍數', () => {
    expect(add2(vec2(1, 2), vec2(3, -4))).toEqual(vec2(4, -2));
    expect(sub2(vec2(1, 2), vec2(3, -4))).toEqual(vec2(-2, 6));
    expect(scale2(vec2(1, -2), 3)).toEqual(vec2(3, -6));
  });

  it('內積、長度、距離', () => {
    expect(dot2(vec2(1, 2), vec2(3, 4))).toBe(11);
    expect(length2(vec2(3, 4))).toBe(5);
    expect(distance2(vec2(1, 1), vec2(4, 5))).toBe(5);
  });

  it('normalize 之後長度是 1，方向不變', () => {
    const n = normalize2(vec2(3, 4));
    expect(length2(n)).toBeCloseTo(1);
    expect(n.x).toBeCloseTo(0.6);
    expect(n.y).toBeCloseTo(0.8);
  });

  it('零向量 normalize 之後還是零向量', () => {
    expect(normalize2(ZERO2)).toEqual(ZERO2);
  });

  it('不修改傳入的向量', () => {
    const a = vec2(1, 2);
    add2(a, vec2(5, 5));
    scale2(a, 10);
    expect(a).toEqual(vec2(1, 2));
  });
});

describe('Vec3', () => {
  it('加、減、乘以倍數', () => {
    expect(add3(vec3(1, 2, 3), vec3(1, 1, 1))).toEqual(vec3(2, 3, 4));
    expect(sub3(vec3(1, 2, 3), vec3(1, 1, 1))).toEqual(vec3(0, 1, 2));
    expect(scale3(vec3(1, 2, 3), -2)).toEqual(vec3(-2, -4, -6));
  });

  it('內積、長度、距離', () => {
    expect(dot3(vec3(1, 2, 3), vec3(4, 5, 6))).toBe(32);
    expect(length3(vec3(2, 3, 6))).toBe(7);
    expect(distance3(vec3(1, 1, 1), vec3(3, 4, 7))).toBe(7);
  });

  it('normalize 之後長度是 1；零向量還是零向量', () => {
    expect(length3(normalize3(vec3(1, 2, 2)))).toBeCloseTo(1);
    expect(normalize3(ZERO3)).toEqual(ZERO3);
  });

  it('toGround 去掉高度（影子的位置）', () => {
    expect(toGround(vec3(1.5, -2, 3))).toEqual(vec2(1.5, -2));
  });
});
