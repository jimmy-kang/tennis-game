// 計分狀態機，見 docs/spec/gameplay.md 的計分
//
// 分 → 局 → 盤。MVP 只打一盤短盤（先贏 4 局且領先 2 局），不打搶七、不打多盤（1.10）。
// 每局換發球；兩局的總數是奇數時換場。

import { opposite, type ServiceCourt, type Side } from './court';
import type { PlayerId } from './hit';

export type ScoreConfig = Readonly<{
  /** 一盤要先贏幾局（還要領先 2 局） */
  gamesToWinSet: number;
}>;

/** MVP：先贏 4 局且領先 2 局 */
export const DEFAULT_SCORE_CONFIG: ScoreConfig = { gamesToWinSet: 4 };

export type Score = Readonly<{
  /** 這一局各贏了幾分（0、1、2、3…，不是 15、30、40） */
  points: Readonly<Record<PlayerId, number>>;
  /** 這一盤各贏了幾局 */
  games: Readonly<Record<PlayerId, number>>;
  /** 這一局的發球者 */
  server: PlayerId;
  /** 每位球員現在在哪一邊 */
  sides: Readonly<Record<PlayerId, Side>>;
  /** 贏得這一盤（比賽）的人；還沒結束是 null */
  winner: PlayerId | null;
}>;

export type ScoreEvent = Readonly<
  | { type: 'point'; winner: PlayerId }
  | { type: 'game'; winner: PlayerId }
  | { type: 'changeServer'; server: PlayerId }
  | { type: 'changeEnds' }
  | { type: 'set'; winner: PlayerId }
>;

export type ScoreResult = Readonly<{ score: Score; events: readonly ScoreEvent[] }>;

export const otherPlayer = (id: PlayerId): PlayerId => (id === 'p1' ? 'p2' : 'p1');

/** 比賽開始：玩家 1 在近端、玩家 2 在遠端 */
export const createScore = (firstServer: PlayerId = 'p1'): Score => ({
  points: { p1: 0, p2: 0 },
  games: { p1: 0, p2: 0 },
  server: firstServer,
  sides: { p1: 'near', p2: 'far' },
  winner: null,
});

/** 領先 2 分（局）以上，而且至少拿到 target */
const hasWon = (mine: number, theirs: number, target: number): boolean =>
  mine >= target && mine - theirs >= 2;

/** winner 贏得一分；比賽已經結束時不變 */
export const awardPoint = (
  score: Score,
  winner: PlayerId,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
): ScoreResult => {
  if (score.winner) return { score, events: [] };
  const loser = otherPlayer(winner);
  const events: ScoreEvent[] = [{ type: 'point', winner }];
  const points = { ...score.points, [winner]: score.points[winner] + 1 };

  if (!hasWon(points[winner], points[loser], 4)) {
    return { score: { ...score, points }, events };
  }

  // 贏得這一局
  events.push({ type: 'game', winner });
  const games = { ...score.games, [winner]: score.games[winner] + 1 };
  if (hasWon(games[winner], games[loser], config.gamesToWinSet)) {
    events.push({ type: 'set', winner });
    return { score: { ...score, points: { p1: 0, p2: 0 }, games, winner }, events };
  }

  const server = otherPlayer(score.server);
  events.push({ type: 'changeServer', server });
  let sides = score.sides;
  if ((games.p1 + games.p2) % 2 === 1) {
    sides = { p1: opposite(sides.p1), p2: opposite(sides.p2) };
    events.push({ type: 'changeEnds' });
  }
  return { score: { points: { p1: 0, p2: 0 }, games, server, sides, winner: null }, events };
};

/** 這一分從哪個發球區發球：這一局的總分是偶數從 Deuce 區，奇數從 Ad 區 */
export const serviceCourt = (score: Score): ServiceCourt =>
  (score.points.p1 + score.points.p2) % 2 === 0 ? 'deuce' : 'ad';

/** 一局裡的分數怎麼唸 */
export type GameCall = Readonly<
  | { type: 'points'; p1: PointCall; p2: PointCall }
  | { type: 'deuce' }
  | { type: 'advantage'; player: PlayerId }
>;

export type PointCall = '0' | '15' | '30' | '40';

const POINT_CALLS: readonly PointCall[] = ['0', '15', '30', '40'];

/** 3 分以上平手是 Deuce，3 分以上領先 1 分是 Advantage，其他照 0、15、30、40 */
export const gameCall = (score: Score): GameCall => {
  const { p1, p2 } = score.points;
  if (p1 >= 3 && p2 >= 3) {
    if (p1 === p2) return { type: 'deuce' };
    return { type: 'advantage', player: p1 > p2 ? 'p1' : 'p2' };
  }
  return { type: 'points', p1: POINT_CALLS[p1] ?? '40', p2: POINT_CALLS[p2] ?? '40' };
};
