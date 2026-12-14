// 向量型別和運算。所有運算都回傳新的物件，不修改傳入的向量

/** 地面上的位置或方向（公尺） */
export type Vec2 = Readonly<{ x: number; y: number }>;

/** 空間中的位置或速度（公尺、公尺／秒），z 是高度 */
export type Vec3 = Readonly<{ x: number; y: number; z: number }>;

export const vec2 = (x: number, y: number): Vec2 => ({ x, y });

export const vec3 = (x: number, y: number, z: number): Vec3 => ({ x, y, z });

export const ZERO2: Vec2 = vec2(0, 0);
export const ZERO3: Vec3 = vec3(0, 0, 0);

export const add2 = (a: Vec2, b: Vec2): Vec2 => vec2(a.x + b.x, a.y + b.y);
export const sub2 = (a: Vec2, b: Vec2): Vec2 => vec2(a.x - b.x, a.y - b.y);
export const scale2 = (v: Vec2, k: number): Vec2 => vec2(v.x * k, v.y * k);
export const dot2 = (a: Vec2, b: Vec2): number => a.x * b.x + a.y * b.y;
export const length2 = (v: Vec2): number => Math.hypot(v.x, v.y);
export const distance2 = (a: Vec2, b: Vec2): number => length2(sub2(a, b));

/** 長度變成 1；零向量回傳零向量 */
export const normalize2 = (v: Vec2): Vec2 => {
  const len = length2(v);
  return len === 0 ? ZERO2 : scale2(v, 1 / len);
};

export const add3 = (a: Vec3, b: Vec3): Vec3 => vec3(a.x + b.x, a.y + b.y, a.z + b.z);
export const sub3 = (a: Vec3, b: Vec3): Vec3 => vec3(a.x - b.x, a.y - b.y, a.z - b.z);
export const scale3 = (v: Vec3, k: number): Vec3 => vec3(v.x * k, v.y * k, v.z * k);
export const dot3 = (a: Vec3, b: Vec3): number => a.x * b.x + a.y * b.y + a.z * b.z;
export const length3 = (v: Vec3): number => Math.hypot(v.x, v.y, v.z);
export const distance3 = (a: Vec3, b: Vec3): number => length3(sub3(a, b));

/** 長度變成 1；零向量回傳零向量 */
export const normalize3 = (v: Vec3): Vec3 => {
  const len = length3(v);
  return len === 0 ? ZERO3 : scale3(v, 1 / len);
};

/** 投影到地面（去掉高度），例如球的影子位置 */
export const toGround = (v: Vec3): Vec2 => vec2(v.x, v.y);
