import { t } from '../i18n';
import { matchStore, type MatchStore } from '../store/match';
import { useMatchStore } from '../store/useMatchStore';
import styles from './PauseNotice.module.css';

type Props = Readonly<{ store?: MatchStore }>;

/** 暫停時顯示的提示；暫停選單在 3.3 加入 */
export const PauseNotice = ({ store = matchStore }: Props) => {
  const paused = useMatchStore((s) => s.status === 'paused', store);
  if (!paused) return null;
  return (
    <div className={styles.notice} role="status">
      {t.pause.notice}
    </div>
  );
};
