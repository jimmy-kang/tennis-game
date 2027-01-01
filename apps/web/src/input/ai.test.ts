import { DEFAULT_PARAMS, createMatch, stepMatch, type MatchState } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import { createAiInput } from './ai';

describe('電腦 AI 的輸入', () => {
  it('還沒有比賽狀態時不動', () => {
    const input = createAiInput('p2', () => undefined, DEFAULT_PARAMS, 1);
    expect(input.read()).toEqual({ move: { x: 0, y: 0 }, shot: null });
  });

  it('輪到自己發球時會發球', () => {
    let state: MatchState = createMatch({
      seed: 1,
      firstServer: 'p2',
      score: { gamesToWinSet: 4 },
    });
    const input = createAiInput('p2', () => state, DEFAULT_PARAMS, 1);
    let served = false;
    for (let i = 0; i < 200 && !served; i += 1) {
      const r = stepMatch(
        state,
        { p1: { move: { x: 0, y: 0 }, shot: null }, p2: input.read() },
        DEFAULT_PARAMS,
      );
      state = r.state;
      served = r.events.some((e) => e.type === 'serve' && e.playerId === 'p2');
    }
    expect(served).toBe(true);
  });
});
