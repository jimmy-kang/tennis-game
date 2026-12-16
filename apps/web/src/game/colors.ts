// 遊戲畫面的顏色。球、球場線、兩位球員不能只靠紅綠區分（見 architecture.md 的無障礙）

export const COLORS = {
  surround: 0x1d5c2e,
  court: 0x2e7a4a,
  line: 0xf5f5f0,
  net: 0xe0e0e0,
  netShadow: 0x0f3a1c,
  ball: 0xe8f23a,
  shadow: 0x000000,
  /** 玩家 1（近端）：藍色 */
  p1: 0x3b82f6,
  /** 玩家 2（遠端）：橘色 */
  p2: 0xf59e0b,
  racket: 0xf5f5f0,
} as const;
