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

/** 擊球，見 docs/spec/gameplay.md 的擊球 */
export type HitParams = Readonly<{
  /** 平擊的球速（m/s） */
  speed: number;
  /** 好球過網時，至少要比球網高多少（m）；不夠高就降低球速重算 */
  netMargin: number;
  /** 往左右瞄準時，落點離中線的距離（m） */
  aimWidth: number;
  /** 瞄準淺、中、深時，落點離球網的距離（m） */
  depthShort: number;
  depthMiddle: number;
  depthDeep: number;
  /** 「完美」時機的範圍：和最佳時機相差幾幀以內 */
  perfectWindow: number;
  /** 「稍早／稍晚」的範圍；超過就是「太早／太晚」 */
  goodWindow: number;
  /** 時機每差一幀，落點往左右偏移多少（m） */
  timingLateral: number;
  /** 各種時機的力道（乘在球速上） */
  perfectPower: number;
  goodPower: number;
  poorPower: number;
  /** 各種時機的落點隨機誤差（m） */
  perfectSpread: number;
  goodSpread: number;
  poorSpread: number;
  /** 太早／太晚時，往下壓的隨機誤差上限（m/s），容易掛網 */
  poorNetError: number;
}>;

/** 球員移動 */
export type PlayerParams = Readonly<{
  /** 最高速度（m/s） */
  maxSpeed: number;
  /** 加速度（m/s²），也用在減速和轉向 */
  acceleration: number;
  /** 球員和球網至少保持的距離（m） */
  netGap: number;
  /** 球員可以跑到邊線外多遠（m） */
  sideRoom: number;
  /** 球員可以退到底線後多遠（m） */
  backRoom: number;
}>;

export type GameParams = Readonly<{
  ball: BallParams;
  hit: HitParams;
  player: PlayerParams;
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
  hit: {
    speed: 26,
    netMargin: 0.25,
    aimWidth: 3,
    depthShort: 5.5,
    depthMiddle: 8.5,
    depthDeep: 10.3,
    perfectWindow: 2,
    goodWindow: 4,
    timingLateral: 0.4,
    perfectPower: 1,
    goodPower: 0.88,
    poorPower: 0.72,
    perfectSpread: 0.3,
    goodSpread: 0.9,
    poorSpread: 3,
    poorNetError: 4,
  },
  player: {
    maxSpeed: 6.5,
    acceleration: 35,
    netGap: 0.4,
    sideRoom: 3.5,
    backRoom: 4.5,
  },
};
