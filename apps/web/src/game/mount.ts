import { AUTO, Game, Scale } from 'phaser';
import { createKeyTracker } from '../input/keyboard';
import type { PlayMode } from '../input/mode';
import { createPlayerInputs } from '../input/players';
import { COLORS } from './colors';
import { GAME_HEIGHT, GAME_WIDTH } from './constants';
import type { DebugPane } from './debug/pane';
import { createTunableParams } from './debug/tunable';
import { MatchScene, type MatchSceneData, type MatchSettings } from './scenes/MatchScene';

/**
 * 在 parent 裡建立 Phaser 遊戲，回傳銷毀函式。
 * 這是 React 唯一能載入的 game 檔案（由 GameCanvas 用 import() 延遲載入）。
 */
export const mountGame = (parent: HTMLElement, mode: PlayMode = 'solo'): (() => void) => {
  const inputs = createPlayerInputs(window, mode);
  // 開發用的發球機：按 R 從對面送一顆球過來
  const feedKey = ['KeyR'];
  const devKeys = createKeyTracker(window, feedKey);
  // 雙人時輪流送給兩位玩家
  const settings: MatchSettings = {
    autoFeed: true,
    feedTarget: mode === '2p' ? 'alternate' : 'p1',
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
  // 參數是可以修改的副本：開發模式的 Tweakpane 直接改這個物件，遊戲下一幀就會用新的值
  const params = createTunableParams();
  let debugPane: DebugPane | undefined;
  let destroyed = false;
  // 正式版的 import.meta.env.DEV 是 false，整段連同 Tweakpane 都不會打包進去
  if (import.meta.env.DEV) {
    void import('./debug/pane').then(({ createDebugPane }) => {
      if (!destroyed) debugPane = createDebugPane(game, params, settings);
    });
  }

  const data: MatchSceneData = {
    inputs,
    params,
    settings,
    consumeFeedRequest: () => devKeys.consumePress(feedKey),
    onFrame: (state) => debugPane?.update(state),
  };
  game.scene.add('MatchScene', MatchScene, true, data);

  return () => {
    destroyed = true;
    debugPane?.destroy();
    inputs.p1.destroy();
    inputs.p2.destroy();
    devKeys.destroy();
    game.destroy(true);
  };
};
