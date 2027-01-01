import { describe, expect, it } from 'vitest';
import { createAiMemory, decideAi, planContact, type AiMemory } from './ai';
import { IDLE_COMMAND, type PlayerCommand } from './command';
import { createMatch, stepMatch, type MatchEvent, type MatchState } from './match';
import { DEFAULT_PARAMS, type GameParams } from './params';
import { movementBounds } from './player';
import type { PlayerId } from './hit';
import { vec2 } from './vector';

const params = DEFAULT_PARAMS;
/** 時機幾乎不會失誤、反應快、全速跑：當成會打的玩家 */
const strong: GameParams = {
  ...params,
  ai: {
    ...params.ai,
    timingJitter: 1.5,
    reactionFrames: 4,
    reactionJitter: 4,
    speedFactor: 1,
    deepRate: 0.8,
  },
};

type Controller = (s: MatchState) => PlayerCommand;

/** 用 AI 控制球員；回傳每一幀要呼叫的函式 */
const ai = (id: PlayerId, seed: number, p: GameParams = params): Controller => {
  let memory: AiMemory = createAiMemory(seed);
  return (s) => {
    const r = decideAi(s, id, memory, p);
    memory = r.memory;
    return r.command;
  };
};

/** 只會發球、不會接球的對手 */
const serveOnly =
  (id: PlayerId): Controller =>
  (s) =>
    s.phase.type === 'serveReady' && s.score.server === id && !s.rally.players[id].swing
      ? { move: vec2(0, 0), shot: 'flat' }
      : IDLE_COMMAND;

/** 跑比賽到結束或 maxFrames，回傳最後的狀態和所有事件 */
const play = (p1: Controller, p2: Controller, seed: number, maxFrames = 60 * 60 * 40) => {
  let s = createMatch({ seed, firstServer: 'p1', score: { gamesToWinSet: 4 } });
  const events: MatchEvent[] = [];
  for (let f = 0; f < maxFrames && s.phase.type !== 'matchOver'; f += 1) {
    const r = stepMatch(s, { p1: p1(s), p2: p2(s) }, params);
    s = r.state;
    events.push(...r.events);
  }
  return { state: s, events };
};

describe('電腦 AI', () => {
  it('輪到自己發球時，等一下就發球', () => {
    const p1 = ai('p1', 1);
    let s = createMatch();
    let servedAt = -1;
    for (let f = 0; f < 200 && servedAt < 0; f += 1) {
      const r = stepMatch(s, { p1: p1(s), p2: IDLE_COMMAND }, params);
      if (r.events.some((e) => e.type === 'serve')) servedAt = f;
      s = r.state;
    }
    expect(servedAt).toBeGreaterThanOrEqual(params.ai.serveDelay);
    expect(servedAt).toBeLessThan(params.ai.serveDelay + 5);
  });

  it('不是自己發球時，發球準備中不動', () => {
    const s = createMatch();
    const r = decideAi(s, 'p2', createAiMemory(1), params);
    expect(r.command).toEqual(IDLE_COMMAND);
  });

  it('只輸出指令，不修改比賽狀態', () => {
    const s = createMatch();
    const before: unknown = JSON.parse(JSON.stringify(s));
    let memory = createAiMemory(1);
    for (let i = 0; i < 100; i += 1) memory = decideAi(s, 'p1', memory, params).memory;
    expect(s).toEqual(before);
  });

  it('預測的站位在球員可以移動的範圍內', () => {
    // 跑到對打中，每一幀都檢查
    const p1 = ai('p1', 3);
    const p2 = ai('p2', 4);
    let s = createMatch({ seed: 5, firstServer: 'p1', score: { gamesToWinSet: 4 } });
    const b = movementBounds('far', params.player);
    let checked = 0;
    for (let f = 0; f < 60 * 20; f += 1) {
      if (s.rally.players.p2.side === 'far') {
        const plan = planContact(s, 'p2', params);
        if (plan) {
          checked += 1;
          expect(plan.stand.x).toBeGreaterThanOrEqual(b.minX);
          expect(plan.stand.x).toBeLessThanOrEqual(b.maxX);
          expect(plan.stand.y).toBeGreaterThanOrEqual(b.minY);
          expect(plan.stand.y).toBeLessThanOrEqual(b.maxY);
        }
      }
      s = stepMatch(s, { p1: p1(s), p2: p2(s) }, params).state;
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('會接發球，也會在對打中把球打回去', () => {
    const { events } = play(ai('p1', 1), ai('p2', 2), 1, 60 * 60 * 3);
    const hits = events.filter((e) => e.type === 'hit');
    expect(hits.some((e) => e.type === 'hit' && e.playerId === 'p1')).toBe(true);
    expect(hits.some((e) => e.type === 'hit' && e.playerId === 'p2')).toBe(true);
    const points = events.filter((e) => e.type === 'pointWon').length;
    // 平均每一分至少來回 2 拍
    expect(hits.length / points).toBeGreaterThan(2);
  });

  it('簡單難度會失誤：有些球打出界或掛網', () => {
    const { events } = play(ai('p1', 1), ai('p2', 2), 2);
    const reasons = events.flatMap((e) => (e.type === 'pointWon' ? [e.reason] : []));
    expect(reasons.filter((r) => r === 'out' || r === 'net').length).toBeGreaterThan(5);
  });

  it('電腦對電腦可以打完一盤', () => {
    const { state } = play(ai('p1', 1), ai('p2', 2), 3);
    expect(state.phase.type).toBe('matchOver');
    expect(state.score.winner).not.toBeNull();
  });

  it('對手只會發球、不會接球時，電腦贏下比賽', () => {
    const { state } = play(serveOnly('p1'), ai('p2', 2), 4);
    expect(state.score.winner).toBe('p2');
  });

  it('打得準的一方可以贏簡單難度', () => {
    let wins = 0;
    for (const seed of [1, 2, 3]) {
      const { state } = play(ai('p1', seed, strong), ai('p2', seed + 100), seed);
      if (state.score.winner === 'p1') wins += 1;
    }
    expect(wins).toBe(3);
  });

  it('同樣的 seed，結果完全相同', () => {
    const a = play(ai('p1', 1), ai('p2', 2), 6, 60 * 60);
    const b = play(ai('p1', 1), ai('p2', 2), 6, 60 * 60);
    expect(a.state).toEqual(b.state);
  });

  it('瞄準方向在 -1 到 1 之間', () => {
    let memory = createAiMemory(9);
    const s = createMatch();
    for (let i = 0; i < 20; i += 1) {
      const r = decideAi(s, 'p1', { ...memory, serveReadyFrame: -1000 }, params);
      memory = r.memory;
      expect(Math.abs(r.command.move.x)).toBeLessThanOrEqual(1);
      expect(r.command.move).not.toEqual(vec2(NaN, NaN));
    }
  });
});
