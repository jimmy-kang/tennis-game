import { t } from '../i18n';
import styles from './App.module.css';
import { GameCanvas } from './GameCanvas';

export const App = () => {
  return (
    <div className={styles.root}>
      <GameCanvas />
      <header className={styles.overlay}>
        <h1 className={styles.title}>{t.appTitle}</h1>
        <p className={styles.hint}>{t.controlsHint}</p>
      </header>
    </div>
  );
};
