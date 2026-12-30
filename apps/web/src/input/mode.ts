// 遊戲模式。MVP 沒有選單（3.3），先用網址參數切換：
// ?mode=2p 是同一台裝置雙人，?mode=practice 是開發用的發球機練習（只在開發模式有效）

export type PlayMode = 'solo' | '2p' | 'practice';

/**
 * 從網址的 query string 讀出遊戲模式；不認得的值都當成單人。
 * devMode 是 false（正式版）時沒有練習模式。
 */
export const parsePlayMode = (search: string, devMode: boolean): PlayMode => {
  const mode = new URLSearchParams(search).get('mode');
  if (mode === '2p') return '2p';
  if (mode === 'practice' && devMode) return 'practice';
  return 'solo';
};
