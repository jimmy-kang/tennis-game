import { createScore } from '@tennis/core';
import { describe, expect, it, vi } from 'vitest';
import { createMatchStore } from './match';

describe('比賽 store', () => {
  it('一開始沒有比賽', () => {
    const s = createMatchStore().getState();
    expect(s.status).toBe('idle');
    expect(s.phase).toBeNull();
    expect(s.score).toBeNull();
    expect(s.lastNotice).toBeNull();
  });

  it('React 送出的指令依序交給 Phaser，取出後就清空', () => {
    const store = createMatchStore();
    store.getState().send({ type: 'start' });
    store.getState().send({ type: 'pause' });
    expect(store.getState().takeCommands()).toEqual([{ type: 'start' }, { type: 'pause' }]);
    expect(store.getState().takeCommands()).toEqual([]);
  });

  it('沒有指令時取出不會通知訂閱者', () => {
    const store = createMatchStore();
    const listener = vi.fn();
    store.subscribe(listener);
    store.getState().takeCommands();
    expect(listener).not.toHaveBeenCalled();
  });

  it('Phaser 更新比賽狀態；值沒變時不通知，React 就不會重新渲染', () => {
    const store = createMatchStore();
    const listener = vi.fn();
    store.subscribe(listener);
    const score = createScore();

    store.getState().sync({ status: 'playing', phase: 'serveReady', score });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getState()).toMatchObject({ status: 'playing', phase: 'serveReady', score });

    // 每一幀都呼叫也一樣：值沒變就不通知
    for (let i = 0; i < 60; i += 1) store.getState().sync({ phase: 'serveReady', score });
    expect(listener).toHaveBeenCalledTimes(1);

    store.getState().sync({ phase: 'rally' });
    expect(listener).toHaveBeenCalledTimes(2);
    expect(store.getState().score).toBe(score);
  });

  it('Phaser 發出得分和比賽結束的事件，每次的 id 都不同', () => {
    const store = createMatchStore();
    store.getState().notify({ type: 'pointWon', winner: 'p1', reason: 'out' });
    const first = store.getState().lastNotice;
    store.getState().notify({ type: 'pointWon', winner: 'p1', reason: 'out' });
    const second = store.getState().lastNotice;
    expect(first?.event).toEqual(second?.event);
    expect(second?.id).not.toBe(first?.id);

    store.getState().notify({ type: 'matchOver', winner: 'p2' });
    expect(store.getState().lastNotice?.event).toEqual({ type: 'matchOver', winner: 'p2' });
  });

  it('可以把比賽清回沒有比賽的狀態', () => {
    const store = createMatchStore();
    store.getState().sync({ status: 'playing', phase: 'rally', score: createScore() });
    store.getState().sync({ status: 'idle', phase: null, score: null });
    expect(store.getState()).toMatchObject({ status: 'idle', phase: null, score: null });
  });
});
