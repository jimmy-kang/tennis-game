import { AUTO, Game, Scale } from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { MatchScene } from './scenes/MatchScene';

/**
 * 在 parent 裡建立 Phaser 遊戲，回傳銷毀函式。
 * 這是 React 唯一能載入的 game 檔案（由 GameCanvas 用 import() 延遲載入）。
 */
export const mountGame = (parent: HTMLElement): (() => void) => {
  const game = new Game({
    type: AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: '#1d5c2e',
    scale: {
      mode: Scale.FIT,
      autoCenter: Scale.CENTER_BOTH,
    },
    scene: [MatchScene],
  });

  return () => {
    game.destroy(true);
  };
};
