import { useEffect, useRef } from 'react';
import type { PlayMode } from '../input/mode';
import styles from './GameCanvas.module.css';

type Props = Readonly<{ mode: PlayMode }>;

/** 建立和銷毀 Phaser 遊戲。Phaser 用 import() 延遲載入，先顯示 React 介面。 */
export const GameCanvas = ({ mode }: Props) => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // StrictMode 會「掛載 → 卸載 → 再掛載」：
    // 第一次的 import() 還沒完成就被卸載時，cancelled 會擋住它，不會多建一個遊戲
    let cancelled = false;
    let destroy: (() => void) | undefined;

    void import('../game/mount').then(({ mountGame }) => {
      if (cancelled) return;
      destroy = mountGame(container, mode);
    });

    return () => {
      cancelled = true;
      destroy?.();
    };
  }, [mode]);

  return <div ref={containerRef} className={styles.canvas} />;
};
