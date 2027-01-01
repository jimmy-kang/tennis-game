import { act, cleanup, render, screen, within } from '@testing-library/react';
import { awardPoint, createScore, type PlayerId, type Score } from '@tennis/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { playerNames, t } from '../i18n';
import { createMatchStore } from '../store/match';
import { NOTICE_MS, Scoreboard } from './Scoreboard';

/** 依序給分 */
const scoreAfter = (winners: readonly PlayerId[], start: Score = createScore()): Score =>
  winners.reduce((s, w) => awardPoint(s, w).score, start);

const row = (id: PlayerId) => within(screen.getByTestId(`score-${id}`));
/** 一列的文字：名字、盤、局、分 */
const cells = (id: PlayerId) =>
  row(id)
    .getAllByRole('cell')
    .map((c) => c.textContent);

const setup = () => {
  const store = createMatchStore();
  render(<Scoreboard store={store} />);
  const sync = (score: Score) => act(() => store.getState().sync({ status: 'playing', score }));
  return { store, sync };
};

describe('記分板', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('沒有比賽時不顯示', () => {
    setup();
    expect(screen.queryByRole('region', { name: t.scoreboard.label })).toBeNull();
  });

  it('store 的比分改變時記分板顯示正確', () => {
    const { sync } = setup();
    sync(createScore());
    expect(cells('p1')).toEqual(['0', '0', '0']);
    expect(cells('p2')).toEqual(['0', '0', '0']);

    sync(scoreAfter(['p1', 'p1', 'p2']));
    expect(cells('p1')).toEqual(['0', '0', '30']);
    expect(cells('p2')).toEqual(['0', '0', '15']);
  });

  it('Deuce 時兩邊都是 40，Advantage 時領先的一方是 Ad', () => {
    const { sync } = setup();
    const deuce = scoreAfter(['p1', 'p2', 'p1', 'p2', 'p1', 'p2']);
    sync(deuce);
    expect(cells('p1')[2]).toBe('40');
    expect(cells('p2')[2]).toBe('40');
    expect(screen.getByText(t.scoreboard.deuce)).toBeTruthy();

    sync(scoreAfter(['p2'], deuce));
    expect(cells('p1')[2]).toBe('40');
    expect(cells('p2')[2]).toBe(t.scoreboard.advantage);
  });

  it('打完一局：局數加一、分數歸零，換對方發球', () => {
    const { sync } = setup();
    sync(createScore());
    expect(row('p1').getByLabelText(t.scoreboard.server)).toBeTruthy();

    sync(scoreAfter(['p1', 'p2', 'p1', 'p1', 'p1']));
    expect(cells('p1')).toEqual(['0', '1', '0']);
    expect(cells('p2')).toEqual(['0', '0', '0']);
    expect(row('p2').getByLabelText(t.scoreboard.server)).toBeTruthy();
    expect(row('p1').queryByLabelText(t.scoreboard.server)).toBeNull();
  });

  it('贏得比賽的一方盤數是 1', () => {
    const { sync } = setup();
    sync(scoreAfter(Array<PlayerId>(16).fill('p2')));
    expect(cells('p2')).toEqual(['1', '4', '0']);
    expect(cells('p1')).toEqual(['0', '0', '0']);
  });

  it('得分時顯示原因，過一段時間消失', () => {
    const { store, sync } = setup();
    sync(createScore());
    act(() => store.getState().notify({ type: 'pointWon', winner: 'p1', reason: 'ace' }));
    expect(screen.getByRole('status').textContent).toBe(
      t.match.point(t.players.p1, t.match.reason.ace),
    );
    act(() => vi.advanceTimersByTime(NOTICE_MS));
    expect(screen.queryByRole('status')).toBeNull();

    for (const reason of ['out', 'net', 'doubleBounce', 'doubleFault'] as const) {
      act(() => store.getState().notify({ type: 'pointWon', winner: 'p2', reason }));
      expect(screen.getByRole('status').textContent).toBe(
        t.match.point(t.players.p2, t.match.reason[reason]),
      );
    }
  });

  it('比賽結束時一直顯示贏家；重新開始後就不顯示', () => {
    const { store, sync } = setup();
    sync(createScore());
    act(() => {
      store.getState().sync({ status: 'over' });
      store.getState().notify({ type: 'matchOver', winner: 'p2' });
    });
    act(() => vi.advanceTimersByTime(NOTICE_MS * 3));
    expect(screen.getByRole('status').textContent).toBe(t.match.matchOver(t.players.p2));

    sync(createScore());
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('單人時玩家 2 顯示成電腦', () => {
    const store = createMatchStore();
    render(<Scoreboard names={playerNames('solo')} store={store} />);
    act(() => store.getState().sync({ status: 'playing', score: createScore() }));
    expect(row('p2').getByText(t.players.computer)).toBeTruthy();
    act(() => store.getState().notify({ type: 'pointWon', winner: 'p2', reason: 'out' }));
    expect(screen.getByRole('status').textContent).toBe(
      t.match.point(t.players.computer, t.match.reason.out),
    );
  });
});
