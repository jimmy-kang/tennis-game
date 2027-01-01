import { AUTO, Game, Scale } from 'phaser';
import type { MatchState } from '@tennis/core';
import { createKeyTracker } from '../input/keyboard';
import type { PlayMode } from '../input/mode';
import { createPlayerInputs } from '../input/players';
import { createAiInput } from '../input/ai';
import { playerNames } from '../i18n';
import { matchStore } from '../store/match';
import { COLORS } from './colors';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import type { DebugPane } from './debug/pane';
import { createTunableParams } from './debug/tunable';
import { MatchScene, type MatchSceneData } from './scenes/MatchScene';
import {
  PracticeScene,
  type PracticeSceneData,
  type PracticeSettings,
} from './scenes/PracticeScene';

/**
 * 在 parent 裡建立 Phaser 遊戲，回傳銷毀函式。
 * 這是 React 唯一能載入的 game 檔案（由 GameCanvas 用 import() 延遲載入）。
 *
 * - 單人、雙人：比賽（MatchScene），規則和計分都由 core 決定；React 透過 store 下「開始比賽」才開始
 * - 練習：開發用的發球機（PracticeScene），只在開發模式有
 */
export const mountGame = (parent: HTMLElement, mode: PlayMode = 'solo'): (() => void) => {
  // 參數是可以修改的副本：開發模式的 Tweakpane 直接改這個物件，遊戲下一幀就會用新的值
  const params = createTunableParams();
  // 單人時玩家 2 是電腦 AI，每一幀讀最新的比賽狀態
  let latestMatch: MatchState | undefined;
  const opponent =
    mode === 'solo'
      ? createAiInput('p2', () => latestMatch, params, Math.floor(Math.random() * 2 ** 31))
      : undefined;
  const inputs = createPlayerInputs(window, mode, opponent);
  const cleanups: (() => void)[] = [inputs.p1.destroy, inputs.p2.destroy];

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
  let settings: PracticeSettings | undefined;
  let debugPane: DebugPane | undefined;
  let destroyed = false;

  if (mode === 'practice') {
    // 開發用的發球機：按 R 從對面送一顆球過來
    const feedKey = ['KeyR'];
    const devKeys = createKeyTracker(window, feedKey);
    cleanups.push(devKeys.destroy);
    settings = { autoFeed: true, feedTarget: 'p1' };
    const data: PracticeSceneData = {
      inputs,
      params,
      settings,
      consumeFeedRequest: () => devKeys.consumePress(feedKey),
      onFrame: (rally) => debugPane?.update(rally),
    };
    game.scene.add('PracticeScene', PracticeScene, true, data);
  } else {
    const data: MatchSceneData = {
      inputs,
      params,
      store: matchStore,
      // 每場比賽用不同的 seed；core 不能用 Math.random，所以在這裡產生
      createSeed: () => Math.floor(Math.random() * 2 ** 31),
      names: playerNames(mode),
      onTick: (match) => {
        latestMatch = match;
      },
      onFrame: (match) => debugPane?.update(match.rally, match),
    };
    game.scene.add('MatchScene', MatchScene, true, data);
  }

  // 正式版的 import.meta.env.DEV 是 false，整段連同 Tweakpane 都不會打包進去
  if (import.meta.env.DEV) {
    void import('./debug/pane').then(({ createDebugPane }) => {
      if (!destroyed) debugPane = createDebugPane(game, params, settings);
    });
  }

  return () => {
    destroyed = true;
    debugPane?.destroy();
    for (const c of cleanups) c();
    game.destroy(true);
  };
};
