// 開發模式調參數用：可以修改的參數副本、滑桿範圍、core 狀態的摘要
//
// 參數的預設值還是只在 packages/core/src/params.ts；這裡只放 Tweakpane 需要的範圍。

import {
  DEFAULT_PARAMS,
  type GameParams,
  type MatchState,
  type RallyState,
  type Vec2,
  type Vec3,
} from '@tennis/core';

type Mutable<T> = { -readonly [K in keyof T]: T[K] extends object ? Mutable<T[K]> : T[K] };

/** 可以直接修改的參數；MatchScene 每一幀都讀同一個物件，所以改了馬上生效 */
export type TunableParams = Mutable<GameParams>;

export type ParamGroup = keyof GameParams;

export const PARAM_GROUPS: readonly ParamGroup[] = [
  'hit',
  'swing',
  'serve',
  'ai',
  'player',
  'ball',
];

export type ParamRange = Readonly<{ min: number; max: number; step: number }>;

const range = (min: number, max: number, step: number): ParamRange => ({ min, max, step });

/** 每個參數的滑桿範圍；新增參數時 TypeScript 會要求在這裡補上範圍 */
export const PARAM_RANGES: { readonly [G in ParamGroup]: Record<keyof GameParams[G], ParamRange> } =
  {
    ball: {
      gravity: range(5, 15, 0.01),
      drag: range(0, 0.05, 0.001),
      bounceRestitution: range(0.3, 1, 0.01),
      bounceFriction: range(0.3, 1, 0.01),
      minBounceSpeed: range(0, 3, 0.1),
      rollingFriction: range(0, 5, 0.1),
      netCordBand: range(0, 0.2, 0.01),
      netCordDamping: range(0, 1, 0.05),
      netCordLift: range(0, 4, 0.1),
      netDamping: range(0, 0.5, 0.01),
    },
    hit: {
      speed: range(10, 45, 0.5),
      netMargin: range(0, 1, 0.05),
      aimWidth: range(0, 4, 0.1),
      depthShort: range(2, 9, 0.1),
      depthMiddle: range(4, 11, 0.1),
      depthDeep: range(6, 11.8, 0.1),
      perfectWindow: range(0, 6, 1),
      goodWindow: range(1, 10, 1),
      timingLateral: range(0, 1.5, 0.05),
      perfectPower: range(0.5, 1.3, 0.01),
      goodPower: range(0.5, 1.3, 0.01),
      poorPower: range(0.3, 1.2, 0.01),
      perfectSpread: range(0, 2, 0.05),
      goodSpread: range(0, 3, 0.05),
      poorSpread: range(0, 6, 0.1),
      poorNetError: range(0, 8, 0.1),
    },
    player: {
      maxSpeed: range(2, 12, 0.1),
      acceleration: range(5, 80, 1),
      netGap: range(0, 2, 0.1),
      sideRoom: range(0, 6, 0.1),
      backRoom: range(0, 8, 0.1),
    },
    swing: {
      frames: range(6, 40, 1),
      sweetFrame: range(1, 30, 1),
      reach: range(0.5, 3, 0.05),
      contactAhead: range(0, 2, 0.05),
      contactBehind: range(0, 2, 0.05),
      maxHeight: range(1, 4, 0.05),
      moveFactor: range(0, 1, 0.05),
    },
    serve: {
      contactHeight: range(1.5, 3.2, 0.05),
      firstSpeed: range(15, 50, 0.5),
      secondSpeed: range(10, 40, 0.5),
      firstSpread: range(0, 3, 0.05),
      secondSpread: range(0, 3, 0.05),
      depth: range(3, 7, 0.1),
      aimWidth: range(0, 2, 0.05),
    },
    ai: {
      reactionFrames: range(0, 40, 1),
      reactionJitter: range(0, 30, 1),
      timingJitter: range(0, 12, 0.5),
      contactHeight: range(0.3, 2.5, 0.05),
      sideOffset: range(0, 1.5, 0.05),
      frontOffset: range(-0.5, 0.7, 0.05),
      deepRate: range(0, 1, 0.05),
      serveDelay: range(0, 180, 1),
      homeBehind: range(-2, 3, 0.1),
      deadzone: range(0.02, 0.5, 0.01),
      speedFactor: range(0.3, 1, 0.05),
    },
  };

/** 從預設值複製一份可以修改的參數，不會改到 DEFAULT_PARAMS */
export const createTunableParams = (): TunableParams => structuredClone(DEFAULT_PARAMS);

/** 把參數改回預設值；在原本的物件上修改，正在跑的遊戲會跟著改 */
export const resetParams = (target: TunableParams): void => {
  for (const group of PARAM_GROUPS) Object.assign(target[group], DEFAULT_PARAMS[group]);
};

/**
 * 和預設值不同的參數，整理成可以直接貼進 params.ts 的文字，例如
 * `hit.speed: 26 → 28`。都沒改時回傳空字串。
 */
export const describeChangedParams = (params: GameParams): string => {
  const lines: string[] = [];
  for (const group of PARAM_GROUPS) {
    const current: Record<string, number> = params[group];
    const defaults: Record<string, number> = DEFAULT_PARAMS[group];
    for (const [key, value] of Object.entries(current)) {
      const before = defaults[key];
      if (before !== undefined && Math.abs(value - before) > 1e-9) {
        lines.push(`${group}.${key}: ${before} → ${Number(value.toFixed(4))}`);
      }
    }
  }
  return lines.join('\n');
};

/** 面板上顯示的 core 狀態 */
export type DebugStats = {
  fps: number;
  frame: number;
  /** 比賽階段，例如 serveReady(1)、rally、dead(point p1 out) */
  phase: string;
  /** 比分：這一局的分數、局數、發球者 */
  score: string;
  ball: string;
  ballSpeed: number;
  lastHitter: string;
  p1: string;
  p2: string;
};

export const createDebugStats = (): DebugStats => ({
  fps: 0,
  frame: 0,
  phase: '-',
  score: '-',
  ball: '-',
  ballSpeed: 0,
  lastHitter: '-',
  p1: '-',
  p2: '-',
});

const fmt = (n: number): string => n.toFixed(2);
const fmtVec = (v: Vec2 | Vec3): string =>
  'z' in v ? `${fmt(v.x)}, ${fmt(v.y)}, ${fmt(v.z)}` : `${fmt(v.x)}, ${fmt(v.y)}`;

const describePhase = (phase: MatchState['phase']): string => {
  switch (phase.type) {
    case 'serveReady':
    case 'serve':
      return `${phase.type}(${phase.serveNumber})`;
    case 'rally':
      return `rally(bounces ${phase.bounces})`;
    case 'dead': {
      const o = phase.outcome;
      if (o.type === 'point') return `dead(point ${o.winner} ${o.reason})`;
      if (o.type === 'fault') return `dead(fault ${o.reason})`;
      return 'dead(let)';
    }
    case 'matchOver':
      return `matchOver(${phase.winner})`;
  }
};

/** 把 core 的狀態寫進 stats（位置單位是公尺，球速是 m/s）；練習時沒有 match */
export const updateDebugStats = (
  stats: DebugStats,
  state: RallyState,
  fps: number,
  match?: MatchState,
): void => {
  if (match) {
    const { points, games, server } = match.score;
    stats.phase = describePhase(match.phase);
    stats.score = `${points.p1}-${points.p2} · games ${games.p1}-${games.p2} · ${server} serves`;
  }
  const { ball, players } = state;
  stats.fps = Math.round(fps);
  stats.frame = state.frame;
  stats.ball = ball ? fmtVec(ball.pos) : '-';
  stats.ballSpeed = ball ? Math.hypot(ball.vel.x, ball.vel.y, ball.vel.z) : 0;
  stats.lastHitter = state.lastHitter ?? '-';
  for (const id of ['p1', 'p2'] as const) {
    const p = players[id];
    stats[id] = `${fmtVec(p.pos)}${p.swing ? ' swing' : ''}`;
  }
};
