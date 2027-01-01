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
  /** 過網時比球網高不到這個高度（m），算擦網：球還是過去，但會變慢、往上彈 */
  netCordBand: number;
  /** 擦網後水平速度保留的比例 */
  netCordDamping: number;
  /** 擦網時往上彈的速度（m/s） */
  netCordLift: number;
  /** 掛網後球往回彈的速度比例 */
  netDamping: number;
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

/** 揮拍：揮拍的長度、最佳時機、碰得到球的範圍 */
export type SwingParams = Readonly<{
  /** 一次揮拍持續幾幀 */
  frames: number;
  /** 揮拍開始後第幾幀是最佳擊球時機 */
  sweetFrame: number;
  /** 左右碰得到球的距離（m） */
  reach: number;
  /** 球在球員前方多近時開始擊球（m） */
  contactAhead: number;
  /** 球已經過了球員，最多還能在身後多遠打到（m） */
  contactBehind: number;
  /** 碰得到球的最高高度（m） */
  maxHeight: number;
  /** 揮拍時移動速度的比例 */
  moveFactor: number;
}>;

/** 發球：按一次擊球鍵就發球，左右方向鍵選外角、中間、內角 */
export type ServeParams = Readonly<{
  /** 擊球點的高度（m） */
  contactHeight: number;
  /** 一發、二發的球速（m/s） */
  firstSpeed: number;
  secondSpeed: number;
  /** 一發、二發的落點隨機誤差（m）；一發快但誤差大，二發慢但比較穩 */
  firstSpread: number;
  secondSpread: number;
  /** 瞄準的落點離球網的距離（m），發球線是 6.4 */
  depth: number;
  /** 往左右瞄準時，落點離發球區中央多遠（m） */
  aimWidth: number;
}>;

/** 電腦 AI（MVP 只有簡單難度，普通和困難在 2.12 加入） */
export type AiParams = Readonly<{
  /** 對方擊球後多久才開始反應（幀），再加上 0 到 reactionJitter 的隨機延遲 */
  reactionFrames: number;
  reactionJitter: number;
  /** 揮拍時機的隨機誤差（幀）；超過 hit.goodWindow 就是太早或太晚，容易出界或掛網 */
  timingJitter: number;
  /** 球彈起後，降到多高時擊球（m） */
  contactHeight: number;
  /** 擊球時站在球的哪裡：左右差多少、後面多少（m） */
  sideOffset: number;
  frontOffset: number;
  /** 瞄準深球的機率，其他時候打中間深度 */
  deepRate: number;
  /** 進入發球準備後等多久才發球（幀） */
  serveDelay: number;
  /** 沒有球要接時，站在底線後面多遠（m） */
  homeBehind: number;
  /** 離目標位置多近就停下來（m） */
  deadzone: number;
  /** 移動速度是球員最高速度的幾倍；簡單難度跑得比較慢，大角度的球會追不到 */
  speedFactor: number;
}>;

export type GameParams = Readonly<{
  ball: BallParams;
  hit: HitParams;
  player: PlayerParams;
  swing: SwingParams;
  serve: ServeParams;
  ai: AiParams;
}>;

export const DEFAULT_PARAMS: GameParams = {
  ball: {
    gravity: 9.81,
    drag: 0.015,
    bounceRestitution: 0.75,
    bounceFriction: 0.75,
    minBounceSpeed: 0.8,
    rollingFriction: 1.5,
    netCordBand: 0.04,
    netCordDamping: 0.5,
    netCordLift: 1.2,
    netDamping: 0.1,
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
  swing: {
    frames: 18,
    sweetFrame: 7,
    reach: 1.6,
    contactAhead: 0.7,
    contactBehind: 1,
    maxHeight: 2.8,
    moveFactor: 0.4,
  },
  serve: {
    contactHeight: 2.6,
    firstSpeed: 34,
    secondSpeed: 24,
    firstSpread: 1.4,
    secondSpread: 0.8,
    depth: 5.2,
    aimWidth: 1.4,
  },
  ai: {
    reactionFrames: 12,
    reactionJitter: 12,
    timingJitter: 5.5,
    contactHeight: 1.1,
    sideOffset: 0.5,
    frontOffset: 0.2,
    deepRate: 0.5,
    serveDelay: 50,
    homeBehind: 0.8,
    deadzone: 0.15,
    speedFactor: 0.8,
  },
};
