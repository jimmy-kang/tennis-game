import { playerNames, t } from '../i18n';
import { parsePlayMode } from '../input/mode';
import styles from './App.module.css';
import { GameCanvas } from './GameCanvas';
import { PauseNotice } from './PauseNotice';
import { Scoreboard } from './Scoreboard';
import { useMatchControls } from './useMatchControls';

// 網址參數在頁面載入後不會變，讀一次就好
const mode = parsePlayMode(window.location.search, import.meta.env.DEV);

export const App = () => {
  // 練習模式沒有比賽
  useMatchControls(mode !== 'practice');
  return (
    <div className={styles.root}>
      <GameCanvas mode={mode} />
      <PauseNotice />
      <header className={styles.overlay}>
        <h1 className={styles.title}>{t.appTitle}</h1>
        <p className={styles.hint}>{t.controlsHint[mode]}</p>
        {mode !== 'practice' && (
          <div>
            <Scoreboard names={playerNames(mode)} />
          </div>
        )}
      </header>
    </div>
  );
};
