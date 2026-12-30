import { act, render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { createMatchStore, type MatchStore } from '../store/match';
import { useMatchControls } from './useMatchControls';

const Controls = ({ enabled, store }: { enabled: boolean; store: MatchStore }) => {
  useMatchControls(enabled, store);
  return null;
};

const esc = () =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
  });

describe('比賽的指令', () => {
  it('進入時開始比賽，離開時送出離開', () => {
    const store = createMatchStore();
    const view = render(<Controls enabled store={store} />);
    expect(store.getState().takeCommands()).toEqual([{ type: 'start' }]);
    view.unmount();
    expect(store.getState().takeCommands()).toEqual([{ type: 'leave' }]);
  });

  it('Esc：進行中送出暫停，暫停時送出繼續，其他時候不送', () => {
    const store = createMatchStore();
    const view = render(<Controls enabled store={store} />);
    store.getState().takeCommands();

    esc();
    expect(store.getState().takeCommands()).toEqual([]);

    act(() => store.getState().sync({ status: 'playing' }));
    esc();
    expect(store.getState().takeCommands()).toEqual([{ type: 'pause' }]);

    act(() => store.getState().sync({ status: 'paused' }));
    esc();
    expect(store.getState().takeCommands()).toEqual([{ type: 'resume' }]);
    view.unmount();
  });

  it('練習模式（enabled 是 false）不送指令', () => {
    const store = createMatchStore();
    const view = render(<Controls enabled={false} store={store} />);
    view.unmount();
    expect(store.getState().takeCommands()).toEqual([]);
  });
});
