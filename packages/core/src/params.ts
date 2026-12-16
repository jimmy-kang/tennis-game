// 遊戲參數集中在這裡，調整手感時只改這個檔案（開發模式可以用 Tweakpane 即時調整，見 tasks.md 2.11）
//
// core 的函式都把參數當成引數傳入，不讀全域變數，所以伺服器和重播都能用同一組參數。

export type BallParams = Readonly<{
  /** 重力加速度（m/s²） */
  gravity: number;
  /** 空氣阻力係數：減速度 = drag × 速度²（1/m） */
  drag: number;
  /** 反彈時垂直速度保留的比例 */
  bounceRestitution: number;
  /** 反彈時水平速度保留的比例 */
  bounceFriction: number;
  /** 反彈後的垂直速度低於這個值，就改成在地上滾（m/s） */
  minBounceSpeed: number;
  /** 在地上滾時每秒損失的速度比例 */
  rollingFriction: number;
}>;

export type GameParams = Readonly<{
  ball: BallParams;
}>;

export const DEFAULT_PARAMS: GameParams = {
  ball: {
    gravity: 9.81,
    drag: 0.015,
    bounceRestitution: 0.75,
    bounceFriction: 0.75,
    minBounceSpeed: 0.8,
    rollingFriction: 1.5,
  },
};
