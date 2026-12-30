import { act, render, screen } from '@testing-library/react';
import { createScore } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { createMatchStore } from '../store/match';
import { useMatchStore } from '../store/useMatchStore';
import { PauseNotice } from './PauseNotice';

describe('暫停提示', () => {
  it('store 的狀態是暫停時才顯示', () => {
    const store = createMatchStore();
    render(<PauseNotice store={store} />);
    expect(screen.queryByText(t.pause.notice)).toBeNull();
    act(() => store.getState().sync({ status: 'paused' }));
    expect(screen.getByText(t.pause.notice)).toBeTruthy();
    act(() => store.getState().sync({ status: 'playing' }));
    expect(screen.queryByText(t.pause.notice)).toBeNull();
  });
});

describe('React 只在需要的值改變時重新渲染', () => {
  it('比賽進行中階段和比分一直改變，只選 status 的元件不會重新渲染', () => {
    const store = createMatchStore();
    let renders = 0;
    const StatusOnly = () => {
      renders += 1;
      return <span>{useMatchStore((s) => s.status, store)}</span>;
    };
    render(<StatusOnly />);
    act(() => store.getState().sync({ status: 'playing' }));
    const before = renders;
    act(() => {
      for (let i = 0; i < 60; i += 1) {
        store.getState().sync({ phase: i % 2 ? 'rally' : 'serve', score: createScore() });
      }
    });
    expect(renders).toBe(before);
  });
});
