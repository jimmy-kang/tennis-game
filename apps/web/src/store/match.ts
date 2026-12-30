// React 和 Phaser 之間的比賽狀態和事件，見 docs/spec/architecture.md 的架構原則 9、10
//
// - React → Phaser：指令（開始比賽、暫停、繼續、離開），React 呼叫 send，Phaser 每一幀用 takeCommands 取出
// - Phaser → React：比賽狀態（狀態、比賽階段、比分）和事件（得分、比賽結束）
// 只在狀態改變時更新，不每一幀更新；球和球員的位置不放在這裡，由 Phaser 自己畫。
// 用 zustand/vanilla 建立，Phaser 不需要 React 也能讀寫。

import type { MatchPhase, PlayerId, PointReason, Score } from '@tennis/core';
import { createStore } from 'zustand/vanilla';

export type MatchCommand = Readonly<{ type: 'start' | 'pause' | 'resume' | 'leave' }>;

/** 比賽的狀態：還沒開始（或已經離開）、進行中、暫停、結束 */
export type MatchStatus = 'idle' | 'playing' | 'paused' | 'over';

export type MatchNoticeEvent = Readonly<
  | { type: 'pointWon'; winner: PlayerId; reason: PointReason }
  | { type: 'matchOver'; winner: PlayerId }
>;

/** Phaser 發給 React 的事件；id 每次都不同，同樣的事件連續發生也能分辨 */
export type MatchNotice = Readonly<{ id: number; event: MatchNoticeEvent }>;

export type MatchView = Readonly<{
  status: MatchStatus;
  /** 目前的比賽階段；沒有比賽時是 null */
  phase: MatchPhase['type'] | null;
  /** 目前的比分；沒有比賽時是 null。core 的比分不會原地修改，所以可以直接比較 */
  score: Score | null;
}>;

export type MatchStoreState = MatchView &
  Readonly<{
    /** 最近一次的事件 */
    lastNotice: MatchNotice | null;
    /** 還沒被 Phaser 取走的指令 */
    commands: readonly MatchCommand[];

    /** React：送出指令給 Phaser */
    send: (command: MatchCommand) => void;
    /** Phaser：取出所有還沒處理的指令 */
    takeCommands: () => readonly MatchCommand[];
    /** Phaser：更新比賽狀態；只有真的改變的欄位才會更新 */
    sync: (view: Partial<MatchView>) => void;
    /** Phaser：發出事件 */
    notify: (event: MatchNoticeEvent) => void;
  }>;

const INITIAL_VIEW: MatchView = { status: 'idle', phase: null, score: null };

export const createMatchStore = () =>
  createStore<MatchStoreState>()((set, get) => ({
    ...INITIAL_VIEW,
    lastNotice: null,
    commands: [],

    send: (command) => set({ commands: [...get().commands, command] }),

    takeCommands: () => {
      const { commands } = get();
      if (commands.length > 0) set({ commands: [] });
      return commands;
    },

    sync: (view) => {
      const current = get();
      const changed: Partial<MatchView> = {};
      for (const key of Object.keys(view) as (keyof MatchView)[]) {
        if (view[key] !== undefined && view[key] !== current[key]) {
          Object.assign(changed, { [key]: view[key] });
        }
      }
      if (Object.keys(changed).length > 0) set(changed);
    },

    notify: (event) => set({ lastNotice: { id: (get().lastNotice?.id ?? 0) + 1, event } }),
  }));

export type MatchStore = ReturnType<typeof createMatchStore>;

/** 整個 App 共用的比賽 store */
export const matchStore: MatchStore = createMatchStore();
