// 遊戲模式。MVP 沒有選單（3.3），先用網址參數切換：?mode=2p 是同一台裝置雙人

export type PlayMode = 'solo' | '2p';

/** 從網址的 query string 讀出遊戲模式；不認得的值都當成單人 */
export const parsePlayMode = (search: string): PlayMode =>
  new URLSearchParams(search).get('mode') === '2p' ? '2p' : 'solo';
