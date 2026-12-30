import { useEffect } from 'react';
import { matchStore, type MatchStore } from '../store/match';

/**
 * 進入比賽畫面時對 Phaser 下「開始比賽」，離開時下「離開」；Esc 暫停和繼續。
 * 只透過 store 送出指令，不直接呼叫 Phaser（架構原則 9、10）。
 */
export const useMatchControls = (enabled: boolean, store: MatchStore = matchStore): void => {
  useEffect(() => {
    if (!enabled) return;
    const { send } = store.getState();
    send({ type: 'start' });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.code !== 'Escape' || event.repeat) return;
      const { status } = store.getState();
      if (status === 'playing') send({ type: 'pause' });
      else if (status === 'paused') send({ type: 'resume' });
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      send({ type: 'leave' });
    };
  }, [enabled, store]);
};
