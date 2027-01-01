// 介面文字集中在這裡，React 和 Phaser 都從這裡讀取
export const zhTW = {
  appTitle: '網球',
  controlsHint: {
    solo: '對電腦：WASD／方向鍵 移動 · J 擊球和發球（同時按方向鍵控制落點）· Esc 暫停 · 網址加上 ?mode=2p 可以兩人對打',
    '2p': '玩家 1：WASD 移動、J 擊球和發球 · 玩家 2：方向鍵移動、/ 擊球和發球 · Esc 暫停',
    practice: '練習：WASD／方向鍵 移動 · J 擊球 · R 發球機',
  },
  scoreboard: {
    label: '記分板',
    games: '局',
    points: '分',
    sets: '盤',
    server: '發球',
    deuce: 'Deuce',
    advantage: 'Ad',
  },
  pause: {
    notice: '暫停中 · 按 Esc 繼續',
  },
  players: {
    p1: '玩家 1',
    p2: '玩家 2',
    computer: '電腦',
  },
  match: {
    serve: (player: string) => `${player} 發球`,
    secondServe: (player: string) => `${player} 二發`,
    fault: {
      out: '發球出界',
      net: '發球掛網',
    },
    let: '擦網重發',
    netCord: '擦網',
    point: (player: string, reason: string) => `${player} 得分 · ${reason}`,
    reason: {
      doubleFault: '雙發失誤',
      out: '出界',
      net: '掛網',
      doubleBounce: '沒接到',
      ace: 'Ace',
    },
    matchOver: (player: string) => `${player} 獲勝！`,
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
