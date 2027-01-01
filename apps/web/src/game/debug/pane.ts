// 開發模式的 Tweakpane 面板：即時調整參數，顯示 FPS 和 core 的狀態
//
// 只能用 import.meta.env.DEV 判斷後動態載入（見 mount.ts），正式版不會包含 Tweakpane。

import type { Game } from 'phaser';
import type { MatchState, RallyState } from '@tennis/core';
import { Pane } from 'tweakpane';
import type { PracticeSettings } from '../scenes/PracticeScene';
import {
  PARAM_GROUPS,
  PARAM_RANGES,
  createDebugStats,
  describeChangedParams,
  resetParams,
  updateDebugStats,
  type TunableParams,
} from './tunable';

export type DebugPane = Readonly<{
  /** 每一幀呼叫，更新顯示的狀態 */
  update: (rally: RallyState, match?: MatchState) => void;
  destroy: () => void;
}>;

export const createDebugPane = (
  game: Game,
  params: TunableParams,
  /** 練習模式的發球機設定；比賽時沒有 */
  settings?: PracticeSettings,
): DebugPane => {
  const pane = new Pane({ title: 'Dev', expanded: true });
  const stats = createDebugStats();

  const state = pane.addFolder({ title: 'state' });
  state.addBinding(stats, 'fps', {
    readonly: true,
    view: 'graph',
    min: 0,
    max: 150,
    interval: 200,
  });
  const integer = (v: number) => v.toFixed(0);
  state.addBinding(stats, 'fps', { readonly: true, interval: 200, format: integer });
  state.addBinding(stats, 'frame', { readonly: true, interval: 100, format: integer });
  const keys = ['phase', 'score', 'ball', 'ballSpeed', 'lastHitter', 'p1', 'p2'] as const;
  for (const key of keys) {
    if ((key === 'phase' || key === 'score') && settings) continue;
    state.addBinding(stats, key, { readonly: true, interval: 100 });
  }

  if (settings) {
    const feeder = pane.addFolder({ title: 'feeder' });
    feeder.addBinding(settings, 'autoFeed');
    feeder.addBinding(settings, 'feedTarget', {
      options: { p1: 'p1', p2: 'p2', alternate: 'alternate' },
    });
  }

  for (const group of PARAM_GROUPS) {
    const folder = pane.addFolder({ title: group, expanded: group === 'hit' });
    const values: Record<string, number> = params[group];
    const ranges: Record<string, { min: number; max: number; step: number }> = PARAM_RANGES[group];
    for (const key of Object.keys(values)) folder.addBinding(values, key, ranges[key]);
  }

  // 把調過的參數複製到剪貼簿，試玩時調到順手的數值可以貼回 params.ts
  pane.addButton({ title: 'copy changed params' }).on('click', () => {
    const text = describeChangedParams(params) || '(no changes)';
    console.info(text);
    void navigator.clipboard?.writeText(text).catch(() => {});
  });

  pane.addButton({ title: 'reset params' }).on('click', () => {
    resetParams(params);
    pane.refresh();
  });

  return {
    update: (rally, match) => updateDebugStats(stats, rally, game.loop.actualFps, match),
    destroy: () => pane.dispose(),
  };
};
