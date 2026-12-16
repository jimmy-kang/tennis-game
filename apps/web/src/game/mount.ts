import { AUTO, Game, Scale } from 'phaser';
import { DEFAULT_PARAMS } from '@tennis/core';
import { createIdleInput } from '../input/InputSource';
import { SOLO_LAYOUT, createKeyboardInput } from '../input/keyboard';
import { COLORS } from './colors';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import { MatchScene, type MatchSceneData } from './scenes/MatchScene';

/**
 * 在 parent 裡建立 Phaser 遊戲，回傳銷毀函式。
 * 這是 React 唯一能載入的 game 檔案（由 GameCanvas 用 import() 延遲載入）。
 */
export const mountGame = (parent: HTMLElement): (() => void) => {
  const inputs = {
    p1: createKeyboardInput(window, SOLO_LAYOUT),
    p2: createIdleInput(),
  };

  const game = new Game({
    type: AUTO,
    parent,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    backgroundColor: COLORS.surround,
    scale: {
      mode: Scale.FIT,
      autoCenter: Scale.CENTER_BOTH,
    },
  });
  const data: MatchSceneData = { inputs, params: DEFAULT_PARAMS };
  game.scene.add('MatchScene', MatchScene, true, data);

  return () => {
    inputs.p1.destroy();
    inputs.p2.destroy();
    game.destroy(true);
  };
};
