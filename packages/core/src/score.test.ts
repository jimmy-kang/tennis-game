import { describe, expect, it } from 'vitest';
import type { PlayerId } from './hit';
import {
  awardPoint,
  createScore,
  gameCall,
  serviceCourt,
  type Score,
  type ScoreConfig,
  type ScoreEvent,
} from './score';

/** 依序給分，回傳最後的比分和所有事件 */
const play = (winners: readonly PlayerId[], start: Score = createScore(), config?: ScoreConfig) => {
  let score = start;
  const events: ScoreEvent[] = [];
  for (const w of winners) {
    const r = awardPoint(score, w, config);
    score = r.score;
    events.push(...r.events);
  }
  return { score, events };
};

const times = (id: PlayerId, n: number): PlayerId[] => Array<PlayerId>(n).fill(id);
/** id 連贏一局（對手 0 分） */
const game = (id: PlayerId) => times(id, 4);
/** 依序讓這些人各贏一局 */
const games = (...ids: PlayerId[]) => ids.flatMap(game);

/** 兩人輪流各贏一局，共 n 局，不會有人贏得這一盤 */
const alternate = (n: number): PlayerId[] =>
  Array.from({ length: n }, (_, i): PlayerId => (i % 2 === 0 ? 'p1' : 'p2'));

describe('一局裡的分數', () => {
  it('0 → 15 → 30 → 40', () => {
    const calls = [0, 1, 2, 3].map((n) => gameCall(play(times('p1', n)).score));
    expect(calls).toEqual([
      { type: 'points', p1: '0', p2: '0' },
      { type: 'points', p1: '15', p2: '0' },
      { type: 'points', p1: '30', p2: '0' },
      { type: 'points', p1: '40', p2: '0' },
    ]);
  });

  it('40:0 再贏一分就贏得這一局', () => {
    const { score, events } = play(game('p1'));
    expect(score.games).toEqual({ p1: 1, p2: 0 });
    expect(score.points).toEqual({ p1: 0, p2: 0 });
    expect(events).toContainEqual({ type: 'game', winner: 'p1' });
  });

  it('40:40 是 Deuce，之後要連贏兩分', () => {
    const deuce = play(['p1', 'p2', 'p1', 'p2', 'p1', 'p2']).score;
    expect(gameCall(deuce)).toEqual({ type: 'deuce' });

    const ad = awardPoint(deuce, 'p1').score;
    expect(gameCall(ad)).toEqual({ type: 'advantage', player: 'p1' });
    expect(ad.games.p1).toBe(0);

    // 被追平回到 Deuce，還是要再連贏兩分
    const backToDeuce = awardPoint(ad, 'p2').score;
    expect(gameCall(backToDeuce)).toEqual({ type: 'deuce' });
    expect(play(['p2'], backToDeuce).score.games.p2).toBe(0);
    expect(play(['p2', 'p2'], backToDeuce).score.games.p2).toBe(1);
  });

  it('發球區：總分偶數從 Deuce 區，奇數從 Ad 區，Deuce 之後也一樣', () => {
    expect(serviceCourt(createScore())).toBe('deuce');
    expect(serviceCourt(play(['p1']).score)).toBe('ad');
    expect(serviceCourt(play(['p1', 'p2']).score)).toBe('deuce');
    expect(serviceCourt(play(['p1', 'p2', 'p1', 'p2', 'p1', 'p2', 'p1']).score)).toBe('ad');
  });
});

describe('換發球和換場', () => {
  it('每局換發球', () => {
    const servers = [0, 1, 2, 3].map((n) => play(games(...times('p1', n))).score.server);
    expect(servers).toEqual(['p1', 'p2', 'p1', 'p2']);
    expect(play(game('p2'), createScore('p2')).score.server).toBe('p1');
  });

  it('奇數局後換場，偶數局後不換', () => {
    const sidesAfter = (n: number) => play(games(...alternate(n))).score.sides;
    expect(sidesAfter(0)).toEqual({ p1: 'near', p2: 'far' });
    expect(sidesAfter(1)).toEqual({ p1: 'far', p2: 'near' });
    expect(sidesAfter(2)).toEqual({ p1: 'far', p2: 'near' });
    expect(sidesAfter(3)).toEqual({ p1: 'near', p2: 'far' });

    const { events } = play(games('p1', 'p2', 'p1'));
    expect(events.filter((e) => e.type === 'changeEnds')).toHaveLength(2);
  });
});

describe('一盤', () => {
  it('4 局制時，4:2 贏得這一盤', () => {
    const { score, events } = play(games('p1', 'p2', 'p1', 'p2', 'p1', 'p1'));
    expect(score.games).toEqual({ p1: 4, p2: 2 });
    expect(score.winner).toBe('p1');
    expect(events.at(-1)).toEqual({ type: 'set', winner: 'p1' });
  });

  it('4 局制時，4:3 繼續，5:3 才贏', () => {
    const at43 = play(games('p1', 'p2', 'p1', 'p2', 'p1', 'p2', 'p1')).score;
    expect(at43.games).toEqual({ p1: 4, p2: 3 });
    expect(at43.winner).toBeNull();

    const at53 = play(game('p1'), at43).score;
    expect(at53.games).toEqual({ p1: 5, p2: 3 });
    expect(at53.winner).toBe('p1');
  });

  it('4:4 之後也要領先 2 局（不打搶七）', () => {
    const at44 = play(games(...alternate(8))).score;
    expect(at44.games).toEqual({ p1: 4, p2: 4 });
    expect(play(games('p2'), at44).score.winner).toBeNull();
    expect(play(games('p2', 'p2'), at44).score.winner).toBe('p2');
  });

  it('每盤局數可以設定', () => {
    const config: ScoreConfig = { gamesToWinSet: 6 };
    expect(play(games(...times('p1', 4)), createScore(), config).score.winner).toBeNull();
    expect(play(games(...times('p1', 6)), createScore(), config).score.winner).toBe('p1');
  });

  it('比賽結束後再給分，比分不變', () => {
    const done = play(games(...times('p1', 4))).score;
    const r = awardPoint(done, 'p2');
    expect(r.score).toBe(done);
    expect(r.events).toEqual([]);
  });
});
