import { t } from '../i18n';
import { parsePlayMode } from '../input/mode';
import styles from './App.module.css';
import { GameCanvas } from './GameCanvas';

// 網址參數在頁面載入後不會變，讀一次就好
const mode = parsePlayMode(window.location.search, import.meta.env.DEV);

export const App = () => {
  return (
    <div className={styles.root}>
      <GameCanvas mode={mode} />
      <header className={styles.overlay}>
        <h1 className={styles.title}>{t.appTitle}</h1>
        <p className={styles.hint}>{t.controlsHint[mode]}</p>
      </header>
    </div>
  );
};
