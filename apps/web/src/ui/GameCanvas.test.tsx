import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// 用假的 mountGame 計算「現在有幾個遊戲」，不需要真的啟動 Phaser
let activeGames = 0;
let createdGames = 0;
let lastMode: string | undefined;
vi.mock('../game/mount', () => ({
  mountGame: (_parent: HTMLElement, mode: string) => {
    lastMode = mode;
    activeGames += 1;
    createdGames += 1;
    return () => {
      activeGames -= 1;
    };
  },
}));

const { GameCanvas } = await import('./GameCanvas');

// 等 import() 的 Promise 完成
const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
};

describe('GameCanvas', () => {
  beforeEach(() => {
    activeGames = 0;
    createdGames = 0;
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it('StrictMode 下只建立一個遊戲', async () => {
    render(
      <StrictMode>
        <GameCanvas mode="solo" />
      </StrictMode>,
    );
    await flush();
    expect(activeGames).toBe(1);
    expect(createdGames).toBe(1);
  });

  it('卸載後銷毀遊戲，再掛載也只有一個遊戲', async () => {
    const first = render(
      <StrictMode>
        <GameCanvas mode="solo" />
      </StrictMode>,
    );
    await flush();
    first.unmount();
    expect(activeGames).toBe(0);

    const second = render(
      <StrictMode>
        <GameCanvas mode="solo" />
      </StrictMode>,
    );
    await flush();
    expect(activeGames).toBe(1);
    second.unmount();
    expect(activeGames).toBe(0);
  });

  it('把遊戲模式交給遊戲', async () => {
    const view = render(<GameCanvas mode="2p" />);
    await flush();
    expect(lastMode).toBe('2p');
    view.unmount();
  });

  it('import() 完成前就卸載，不會建立遊戲', async () => {
    const view = render(<GameCanvas mode="solo" />);
    view.unmount();
    await flush();
    expect(createdGames).toBe(0);
  });
});
