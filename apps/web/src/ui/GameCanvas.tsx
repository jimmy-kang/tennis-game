import { useEffect, useRef } from 'react';
import styles from './GameCanvas.module.css';

/** 建立和銷毀 Phaser 遊戲。Phaser 用 import() 延遲載入，先顯示 React 介面。 */
export const GameCanvas = () => {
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
      destroy = mountGame(container);
    });

    return () => {
      cancelled = true;
      destroy?.();
    };
  }, []);

  return <div ref={containerRef} className={styles.canvas} />;
};
