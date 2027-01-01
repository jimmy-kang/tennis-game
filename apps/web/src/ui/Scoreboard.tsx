import { PLAYER_IDS } from '@tennis/core';
import { useEffect, useState } from 'react';
import { t, type PlayerNames } from '../i18n';
import { matchStore, type MatchNotice, type MatchStore } from '../store/match';
import { useMatchStore } from '../store/useMatchStore';
import styles from './Scoreboard.module.css';
import { isDeuce, pointText, setsWon } from './scoreboardText';

/** 得分原因顯示多久（毫秒） */
export const NOTICE_MS = 2000;

type Props = Readonly<{ names?: PlayerNames; store?: MatchStore }>;

/** 得分的文字：誰得分、為什麼；其他事件不顯示 */
const noticeText = (notice: MatchNotice | null, names: PlayerNames): string | null => {
  if (!notice) return null;
  const { event } = notice;
  if (event.type === 'pointWon') {
    return t.match.point(names[event.winner], t.match.reason[event.reason]);
  }
  return t.match.matchOver(names[event.winner]);
};

/**
 * 記分板：從 store 讀比分，顯示盤、局、分和發球方；得分時顯示原因。
 * 只在比分或事件改變時重新渲染，不跟著每一幀更新。
 */
export const Scoreboard = ({ names = t.players, store = matchStore }: Props) => {
  const score = useMatchStore((s) => s.score, store);
  const notice = useMatchStore((s) => s.lastNotice, store);
  const over = useMatchStore((s) => s.status === 'over', store);
  const [hiddenId, setHiddenId] = useState<number | null>(null);

  // 得分的訊息顯示一段時間後消失；比賽結束的訊息在比賽結束期間一直顯示
  useEffect(() => {
    if (!notice || notice.event.type === 'matchOver') return;
    const { id } = notice;
    const timer = setTimeout(() => setHiddenId(id), NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  if (!score) return null;
  const visible =
    notice !== null && notice.id !== hiddenId && (notice.event.type === 'pointWon' || over);
  const message = visible ? noticeText(notice, names) : null;

  return (
    <section className={styles.board} aria-label={t.scoreboard.label}>
      <table className={styles.table}>
        <thead>
          <tr>
            <th />
            <th>{t.scoreboard.sets}</th>
            <th>{t.scoreboard.games}</th>
            <th>{isDeuce(score) ? t.scoreboard.deuce : t.scoreboard.points}</th>
          </tr>
        </thead>
        <tbody>
          {PLAYER_IDS.map((id) => (
            <tr key={id} data-testid={`score-${id}`}>
              <th scope="row" className={styles.name}>
                <span
                  className={score.server === id ? styles.serving : styles.notServing}
                  aria-label={score.server === id ? t.scoreboard.server : undefined}
                />
                {names[id]}
              </th>
              <td>{setsWon(score, id)}</td>
              <td>{score.games[id]}</td>
              <td className={styles.points}>{pointText(score, id)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {message && (
        <p className={styles.notice} role="status">
          {message}
        </p>
      )}
    </section>
  );
};
