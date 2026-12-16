// 可以設定 seed 的亂數，見 docs/spec/architecture.md 的架構原則 2
//
// core 不能用 Math.random()：同樣的 seed 和輸入，在用戶端和伺服器要算出同樣的結果。
// 亂數的狀態是一個 32 位元整數（純資料），可以放進比賽狀態、存檔、在伺服器重現。

/** 亂數產生器的狀態 */
export type RngState = number;

export type RandomResult = Readonly<{ value: number; state: RngState }>;

/** 用 seed 建立亂數狀態；seed 會轉成 32 位元的無號整數 */
export const createRng = (seed: number): RngState => seed >>> 0;

/** mulberry32：回傳 [0, 1) 之間的亂數和下一個狀態 */
export const nextRandom = (state: RngState): RandomResult => {
  const next = (state + 0x6d2b79f5) >>> 0;
  let t = next;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, state: next };
};

/** 回傳 [min, max) 之間的亂數和下一個狀態 */
export const randomRange = (state: RngState, min: number, max: number): RandomResult => {
  const r = nextRandom(state);
  return { value: min + (max - min) * r.value, state: r.state };
};
