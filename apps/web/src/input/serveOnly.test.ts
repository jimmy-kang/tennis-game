import { createMatch, type MatchState } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import { createServeOnlyInput } from './serveOnly';

/** 把比賽狀態的幀數和發球者改成想要的值 */
const at = (frame: number, server: 'p1' | 'p2', phase?: MatchState['phase']): MatchState => {
  const m = createMatch();
  return {
    ...m,
    rally: { ...m.rally, frame },
    score: { ...m.score, server },
    phase: phase ?? m.phase,
  };
};

describe('只會發球的暫時輸入', () => {
  it('輪到自己發球時，等一下才發球', () => {
    let state = at(0, 'p2');
    const input = createServeOnlyInput('p2', () => state, 10);
    expect(input.read().shot).toBeNull();
    state = at(9, 'p2');
    expect(input.read().shot).toBeNull();
    state = at(10, 'p2');
    expect(input.read().shot).toBe('flat');
  });

  it('不是自己發球、或不是發球準備時都不動', () => {
    let state = at(100, 'p1');
    const input = createServeOnlyInput('p2', () => state, 0);
    expect(input.read()).toEqual({ move: { x: 0, y: 0 }, shot: null });
    state = at(100, 'p2', { type: 'rally', bounces: 0, touchedNet: false, afterServe: false });
    expect(input.read().shot).toBeNull();
  });

  it('還沒有比賽狀態時不動', () => {
    const input = createServeOnlyInput('p2', () => undefined, 0);
    expect(input.read().shot).toBeNull();
  });
});
