// 介面文字集中在這裡，React 和 Phaser 都從這裡讀取
export const zhTW = {
  appTitle: '網球',
  controlsHint: {
    solo: 'WASD／方向鍵 移動 · J 擊球（同時按方向鍵控制落點）· R 發球機 · 網址加上 ?mode=2p 可以兩人對打',
    '2p': '玩家 1：WASD 移動、J 擊球 · 玩家 2：方向鍵移動、數字鍵 1 或 / 擊球 · R 發球機',
  },
  timing: {
    perfect: '完美！',
    goodEarly: '稍早',
    goodLate: '稍晚',
    poorEarly: '太早',
    poorLate: '太晚',
    whiff: '揮空',
  },
} as const;
