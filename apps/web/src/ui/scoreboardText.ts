import { gameCall, type PlayerId, type Score } from '@tennis/core';
import { t } from '../i18n';

/**
 * 記分板上每位球員這一局的分數：0／15／30／40，Deuce 時兩邊都是 40，Advantage 時領先的一方是 Ad。
 * 怎麼唸由 core 的 gameCall 決定，這裡只換成要顯示的文字。
 */
export const pointText = (score: Score, id: PlayerId): string => {
  const call = gameCall(score);
  switch (call.type) {
    case 'points':
      return call[id];
    case 'deuce':
      return '40';
    case 'advantage':
      return call.player === id ? t.scoreboard.advantage : '40';
  }
};

/** 這一局是不是 Deuce，記分板上另外標示 */
export const isDeuce = (score: Score): boolean => gameCall(score).type === 'deuce';

/** MVP 只打一盤：贏得比賽就是贏了一盤 */
export const setsWon = (score: Score, id: PlayerId): number => (score.winner === id ? 1 : 0);
