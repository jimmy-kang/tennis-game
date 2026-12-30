// 比賽流程狀態機，見 docs/spec/gameplay.md 的比賽流程和規則判定
//
// 發球準備 → 發球 → 對打 → 死球（得分、失誤或重發）→ 下一分 … → 比賽結束
//
// 球的物理、擊球和球網碰撞都交給 rally.ts，這裡只判定規則、計分和換場。
// 輸入是每位球員的指令，輸出是新的狀態和事件；畫面只負責顯示（架構原則 7）。

import { isServeIn, isLandingIn } from './collision';
import type { PlayerCommand } from './command';
import {
  COURT_HALF_LENGTH,
  COURT_HALF_WIDTH,
  forwardSign,
  opposite,
  serviceBox,
  type ServiceCourt,
  type Side,
} from './court';
import { solveShot, type PlayerId } from './hit';
import { clamp } from './math';
import type { GameParams } from './params';
import { randomRange } from './random';
import {
  createRally,
  stepRally,
  type RallyEvent,
  type RallyPlayer,
  type RallyState,
} from './rally';
import {
  DEFAULT_SCORE_CONFIG,
  awardPoint,
  createScore,
  otherPlayer,
  serviceCourt,
  type Score,
  type ScoreConfig,
  type ScoreEvent,
} from './score';
import { vec2, vec3, type Vec2 } from './vector';

/** 失分的原因 */
export type PointReason =
  /** 雙發失誤 */
  | 'doubleFault'
  /** 打出界 */
  | 'out'
  /** 掛網，球沒過去 */
  | 'net'
  /** 沒接到：球在自己這一邊落地兩次，或彈出去了 */
  | 'doubleBounce'
  /** 發球進了，接發球者沒碰到球 */
  | 'ace';

/** 發球失誤的原因 */
export type FaultReason = 'out' | 'net';

/** 死球之後要做什麼 */
export type DeadBallOutcome = Readonly<
  | { type: 'point'; winner: PlayerId; reason: PointReason }
  | { type: 'fault'; reason: FaultReason }
  | { type: 'let' }
>;

export type MatchPhase = Readonly<
  /** 發球準備：發球者在底線後面左右移動，按擊球鍵發球 */
  | { type: 'serveReady'; serveNumber: 1 | 2 }
  /** 發球飛行中，還沒落地 */
  | { type: 'serve'; serveNumber: 1 | 2; touchedNet: boolean }
  /**
   * 對打：bounces 是上一次擊球之後，球在對方場地落地的次數；
   * afterServe 是接發球者還沒碰到球（這時沒接到就是 Ace）
   */
  | { type: 'rally'; bounces: number; touchedNet: boolean; afterServe: boolean }
  /** 死球：停一下讓玩家看清楚，到 resumeFrame 再處理 outcome */
  | { type: 'dead'; outcome: DeadBallOutcome; serveNumber: 1 | 2; resumeFrame: number }
  | { type: 'matchOver'; winner: PlayerId }
>;

export type MatchState = Readonly<{
  rally: RallyState;
  score: Score;
  phase: MatchPhase;
}>;

export type MatchEvent = Readonly<
  | RallyEvent
  | { type: 'serve'; playerId: PlayerId; serveNumber: 1 | 2 }
  | { type: 'fault'; reason: FaultReason; serveNumber: 1 | 2 }
  | { type: 'let' }
  | { type: 'pointWon'; winner: PlayerId; reason: PointReason }
  | ScoreEvent
  | { type: 'matchOver'; winner: PlayerId }
>;

export type MatchStepResult = Readonly<{ state: MatchState; events: readonly MatchEvent[] }>;

export type MatchConfig = Readonly<{ seed: number; firstServer: PlayerId; score: ScoreConfig }>;

export const DEFAULT_MATCH_CONFIG: MatchConfig = {
  seed: 1,
  firstServer: 'p1',
  score: DEFAULT_SCORE_CONFIG,
};

/** 得分或失分後停多久（幀） */
export const POINT_PAUSE_FRAMES = 90;
/** 發球失誤、重發後停多久（幀） */
export const FAULT_PAUSE_FRAMES = 60;

/** 發球者站在底線後面多遠（m） */
const SERVER_BEHIND = 0.3;
/** 發球者離中線至少多遠（m） */
const SERVER_MIN_X = 0.3;
/** 接發球者站在底線後面多遠（m） */
const RECEIVER_BEHIND = 1;

const baselineY = (side: Side, behind: number): number =>
  -forwardSign(side) * (COURT_HALF_LENGTH + behind);

/** 發球區在 +x 還是 -x */
const boxSign = (side: Side, court: ServiceCourt): 1 | -1 =>
  serviceBox(side, court).minX >= 0 ? 1 : -1;

const placePlayer = (player: RallyPlayer, side: Side, pos: Vec2): RallyPlayer => ({
  ...player,
  side,
  pos,
  vel: vec2(0, 0),
  swing: null,
});

/**
 * 每一分開始前，依比分把兩位球員放到發球位置：
 * 發球者站在自己這一邊的發球區後面，接發球者站在對角的發球區後面。
 */
const setUpPoint = (rally: RallyState, score: Score): RallyState => {
  const court = serviceCourt(score);
  const server = score.server;
  const receiver = otherPlayer(server);
  const serverSide = score.sides[server];
  const receiverSide = score.sides[receiver];
  const players = {
    [server]: placePlayer(
      rally.players[server],
      serverSide,
      vec2(boxSign(serverSide, court) * 1, baselineY(serverSide, SERVER_BEHIND)),
    ),
    [receiver]: placePlayer(
      rally.players[receiver],
      receiverSide,
      vec2(boxSign(receiverSide, court) * 2.5, baselineY(receiverSide, RECEIVER_BEHIND)),
    ),
  } as Record<PlayerId, RallyPlayer>;
  return { ...rally, players, ball: null, lastHitter: null };
};

export const createMatch = (config: MatchConfig = DEFAULT_MATCH_CONFIG): MatchState => {
  const score = createScore(config.firstServer);
  return {
    rally: setUpPoint(createRally(config.seed), score),
    score,
    phase: { type: 'serveReady', serveNumber: 1 },
  };
};

/** 發球準備時，發球者只能在自己這一半的底線後面左右移動 */
const keepServerBehindLine = (player: RallyPlayer, court: ServiceCourt): RallyPlayer => {
  const sign = boxSign(player.side, court);
  const x = sign * clamp(player.pos.x * sign, SERVER_MIN_X, COURT_HALF_WIDTH);
  // 只保留左右的速度；碰到範圍邊緣時停下來
  const vx = x === player.pos.x ? player.vel.x : 0;
  return { ...player, pos: vec2(x, baselineY(player.side, SERVER_BEHIND)), vel: vec2(vx, 0) };
};

/** 發球：從發球者頭上把球打向對角的發球區；左右瞄準外角、中間、內角 */
const serveBall = (
  rally: RallyState,
  score: Score,
  serveNumber: 1 | 2,
  params: GameParams,
): RallyState => {
  const sp = params.serve;
  const server = rally.players[score.server];
  const receiverSide = opposite(server.side);
  const box = serviceBox(receiverSide, serviceCourt(score));
  const aimX = server.swing?.aim.x ?? 0;
  const spread = serveNumber === 1 ? sp.firstSpread : sp.secondSpread;
  const speed = serveNumber === 1 ? sp.firstSpeed : sp.secondSpeed;

  // 每次發球都固定取兩個亂數，結果才容易重現
  const r1 = randomRange(rally.rng, -spread, spread);
  const r2 = randomRange(r1.state, -spread, spread);
  const centerX = (box.minX + box.maxX) / 2;
  const target = vec2(
    centerX + clamp(aimX, -1, 1) * sp.aimWidth + r1.value,
    forwardSign(server.side) * (sp.depth + r2.value),
  );
  const from = vec3(server.pos.x, server.pos.y, sp.contactHeight);
  const vel = solveShot(from, target, speed, params.ball);
  return { ...rally, rng: r2.state, ball: { pos: from, vel }, lastHitter: server.id };
};

/** 球員 id 是不是在 side 這一邊 */
const playerOn = (rally: RallyState, side: Side): PlayerId =>
  rally.players.p1.side === side ? 'p1' : 'p2';

const dead = (
  outcome: DeadBallOutcome,
  serveNumber: 1 | 2,
  frame: number,
): Extract<MatchPhase, { type: 'dead' }> => ({
  type: 'dead',
  outcome,
  serveNumber,
  resumeFrame: frame + (outcome.type === 'point' ? POINT_PAUSE_FRAMES : FAULT_PAUSE_FRAMES),
});

/** 發球落地或出問題時的判定；回傳 undefined 代表發球還在飛 */
const judgeServe = (
  phase: Extract<MatchPhase, { type: 'serve' }>,
  rally: RallyState,
  score: Score,
  events: readonly RallyEvent[],
): MatchPhase | undefined => {
  const receiverSide = rally.players[otherPlayer(score.server)].side;
  let touchedNet = phase.touchedNet;
  for (const e of events) {
    if (e.type === 'net' && e.contact === 'net') {
      return dead({ type: 'fault', reason: 'net' }, phase.serveNumber, rally.frame);
    }
    if (e.type === 'net') touchedNet = true;
    if (e.type === 'bounce') {
      if (!isServeIn(e.position, receiverSide, serviceCourt(score))) {
        return dead({ type: 'fault', reason: 'out' }, phase.serveNumber, rally.frame);
      }
      // 擦網後落在正確的發球區：重發；沒碰網：開始對打，球已經在接發球者這一邊落地一次
      if (touchedNet) return dead({ type: 'let' }, phase.serveNumber, rally.frame);
      return { type: 'rally', bounces: 1, touchedNet: false, afterServe: true };
    }
    if (e.type === 'ballGone') {
      return dead({ type: 'fault', reason: 'out' }, phase.serveNumber, rally.frame);
    }
  }
  return { ...phase, touchedNet };
};

/** 對打中的判定：出界、掛網、兩跳 */
const judgeRally = (
  phase: Extract<MatchPhase, { type: 'rally' }>,
  rally: RallyState,
  events: readonly RallyEvent[],
): MatchPhase => {
  let { bounces, touchedNet, afterServe } = phase;
  const hitter = rally.lastHitter;
  if (hitter === null || hitter === 'feeder') return phase;
  const hitterSide = rally.players[hitter].side;
  const targetSide = opposite(hitterSide);
  const lose = (loser: PlayerId, reason: PointReason) =>
    dead({ type: 'point', winner: otherPlayer(loser), reason }, 1, rally.frame);

  // 接發球者沒碰到發球就是 Ace，其他時候是沒接到
  const notReturned = (): PointReason => (afterServe ? 'ace' : 'doubleBounce');

  for (const e of events) {
    if (e.type === 'hit') {
      bounces = 0;
      touchedNet = false;
      afterServe = false;
    } else if (e.type === 'net') {
      touchedNet = true;
    } else if (e.type === 'bounce') {
      if (bounces === 0) {
        // 擊球之後第一次落地：要落在對方場地內
        if (!isLandingIn(e.position, targetSide)) {
          const reason = touchedNet && e.position.y * forwardSign(hitterSide) < 0 ? 'net' : 'out';
          return lose(hitter, reason);
        }
        bounces = 1;
      } else {
        // 在對方場地落地第二次：對方沒接到
        return lose(playerOn(rally, targetSide), notReturned());
      }
    } else if (e.type === 'ballGone') {
      // 還沒落地就飛走是出界；落地一次之後才飛走是對方沒接到
      return bounces === 0 ? lose(hitter, 'out') : lose(playerOn(rally, targetSide), notReturned());
    }
  }
  return { type: 'rally', bounces, touchedNet, afterServe };
};

/** 死球時間結束：依結果計分，或準備下一次發球 */
const resume = (
  state: MatchState,
  phase: Extract<MatchPhase, { type: 'dead' }>,
  config: ScoreConfig,
  events: MatchEvent[],
): MatchState => {
  const { outcome } = phase;
  if (outcome.type === 'let') {
    return {
      ...state,
      rally: setUpPoint(state.rally, state.score),
      phase: { type: 'serveReady', serveNumber: phase.serveNumber },
    };
  }
  if (outcome.type === 'fault' && phase.serveNumber === 1) {
    return {
      ...state,
      rally: setUpPoint(state.rally, state.score),
      phase: { type: 'serveReady', serveNumber: 2 },
    };
  }
  // 得分，或二發也失誤（雙發失誤已經在失誤時轉成得分，這裡不會遇到）
  if (outcome.type !== 'point') return state;
  const r = awardPoint(state.score, outcome.winner, config);
  events.push(...r.events);
  if (r.score.winner) {
    events.push({ type: 'matchOver', winner: r.score.winner });
    return {
      ...state,
      rally: { ...state.rally, ball: null },
      score: r.score,
      phase: { type: 'matchOver', winner: r.score.winner },
    };
  }
  return {
    rally: setUpPoint(state.rally, r.score),
    score: r.score,
    phase: { type: 'serveReady', serveNumber: 1 },
  };
};

/** 前進一幀 */
export const stepMatch = (
  state: MatchState,
  commands: Readonly<Record<PlayerId, PlayerCommand>>,
  params: GameParams,
  config: ScoreConfig = DEFAULT_SCORE_CONFIG,
): MatchStepResult => {
  const { phase, score } = state;
  const events: MatchEvent[] = [];

  if (phase.type === 'dead' && state.rally.frame >= phase.resumeFrame) {
    const next = resume(state, phase, config, events);
    return { state: next, events };
  }

  const r = stepRally(state.rally, commands, params, phase.type === 'rally');
  let rally = r.state;
  events.push(...r.events);

  switch (phase.type) {
    case 'serveReady': {
      const server = score.server;
      const court = serviceCourt(score);
      const player = keepServerBehindLine(rally.players[server], court);
      rally = { ...rally, players: { ...rally.players, [server]: player } };
      // 發球者這一幀開始揮拍就發球
      if (!r.events.some((e) => e.type === 'swing' && e.playerId === server)) {
        return { state: { ...state, rally }, events };
      }
      const swing = player.swing && { ...player.swing, contacted: true };
      rally = {
        ...rally,
        players: { ...rally.players, [server]: { ...player, swing } },
      };
      rally = serveBall(rally, score, phase.serveNumber, params);
      events.push({ type: 'serve', playerId: server, serveNumber: phase.serveNumber });
      return {
        state: {
          ...state,
          rally,
          phase: { type: 'serve', serveNumber: phase.serveNumber, touchedNet: false },
        },
        events,
      };
    }
    case 'serve': {
      let next = judgeServe(phase, rally, score, r.events) ?? phase;
      if (next.type === 'dead' && next.outcome.type === 'fault') {
        events.push({ type: 'fault', reason: next.outcome.reason, serveNumber: phase.serveNumber });
        if (phase.serveNumber === 2) {
          // 雙發失誤：接發球者得分
          const winner = otherPlayer(score.server);
          next = dead({ type: 'point', winner, reason: 'doubleFault' }, 2, rally.frame);
          events.push({ type: 'pointWon', winner, reason: 'doubleFault' });
        }
      } else if (next.type === 'dead' && next.outcome.type === 'let') {
        events.push({ type: 'let' });
      }
      return { state: { ...state, rally, phase: next }, events };
    }
    case 'rally': {
      const next = judgeRally(phase, rally, r.events);
      if (next.type === 'dead' && next.outcome.type === 'point') {
        events.push({ type: 'pointWon', winner: next.outcome.winner, reason: next.outcome.reason });
      }
      return { state: { ...state, rally, phase: next }, events };
    }
    case 'dead':
    case 'matchOver':
      return { state: { ...state, rally }, events };
  }
};
