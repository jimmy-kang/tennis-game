// 對打：球員的移動和揮拍，每幀用指令更新一次
//
// 這裡只有「沒有規則的對打」：規則、發球和計分在 match.ts（1.7），它把對打狀態包在裡面。
// 開發用的發球機（feedBall）從對面送球過來，用來測試擊球手感。

import { isRolling, type Ball } from './ball';
import { stepBallInCourt, type NetContact } from './collision';
import type { PlayerCommand } from './command';
import { COURT_HALF_LENGTH, forwardSign, opposite, type Side } from './court';
import {
  applyHit,
  solveShot,
  type Aim,
  type HitEvent,
  type PlayerId,
  type ShotType,
  type TimingQuality,
} from './hit';
import type { GameParams } from './params';
import { createPlayer, stepPlayer, type Player } from './player';
import { createRng, randomRange, type RngState } from './random';
import { DT } from './time';
import { length2, vec2, vec3, type Vec2 } from './vector';

export type Swing = Readonly<{
  /** 揮拍開始的幀 */
  startFrame: number;
  shotType: ShotType;
  /** 按下擊球鍵時的瞄準方向 */
  aim: Aim;
  /** 這次揮拍是否已經碰到球 */
  contacted: boolean;
}>;

export type RallyPlayer = Readonly<Player & { swing: Swing | null }>;

/** 最後碰到球的是誰：球員或發球機 */
export type BallOwner = PlayerId | 'feeder';

export type RallyState = Readonly<{
  frame: number;
  rng: RngState;
  players: Readonly<Record<PlayerId, RallyPlayer>>;
  /** 場上的球；沒有球是 null */
  ball: Ball | null;
  lastHitter: BallOwner | null;
}>;

export type RallyEvent = Readonly<
  | { type: 'swing'; playerId: PlayerId }
  | { type: 'hit'; playerId: PlayerId; quality: TimingQuality; hit: HitEvent }
  | { type: 'whiff'; playerId: PlayerId }
  | { type: 'feed'; target: PlayerId }
  | { type: 'bounce'; position: Vec2 }
  | { type: 'net'; contact: NetContact }
  | { type: 'ballGone' }
>;

export type RallyStepResult = Readonly<{ state: RallyState; events: readonly RallyEvent[] }>;

export const PLAYER_IDS: readonly PlayerId[] = ['p1', 'p2'];

/** 玩家 1 在近端、玩家 2 在遠端，都站在底線後面 */
export const createRally = (seed = 1): RallyState => ({
  frame: 0,
  rng: createRng(seed),
  ball: null,
  lastHitter: null,
  players: {
    p1: { ...createPlayer('p1', 'near', vec2(0, -12.5)), swing: null },
    p2: { ...createPlayer('p2', 'far', vec2(0, 12.5)), swing: null },
  },
});

/** 揮拍進度 0–1；沒有在揮拍時回傳 null */
export const swingProgress = (player: RallyPlayer, frame: number, params: GameParams) =>
  player.swing ? Math.min(1, (frame - player.swing.startFrame) / params.swing.frames) : null;

/** 依移動方向算出瞄準方向：左右照舊，往對手的方向是深 */
export const aimFromMove = (move: PlayerCommand['move'], side: Side): Aim => ({
  x: move.x,
  depth: move.y * forwardSign(side),
});

const stepRallyPlayer = (
  player: RallyPlayer,
  command: PlayerCommand,
  frame: number,
  params: GameParams,
  events: RallyEvent[],
  ballIncoming: boolean,
): RallyPlayer => {
  let swing = player.swing;
  if (swing && frame - swing.startFrame >= params.swing.frames) {
    // 只有球正飛向自己時沒碰到才算揮空；場上沒球時空揮不算
    if (!swing.contacted && ballIncoming) events.push({ type: 'whiff', playerId: player.id });
    swing = null;
  }
  if (!swing && command.shot) {
    swing = {
      startFrame: frame,
      shotType: command.shot,
      aim: aimFromMove(command.move, player.side),
      contacted: false,
    };
    events.push({ type: 'swing', playerId: player.id });
  }
  const moved = stepPlayer(
    player,
    command.move,
    DT,
    params.player,
    swing ? params.swing.moveFactor : 1,
  );
  return { ...moved, swing };
};

/**
 * 球是否在球員碰得到的範圍內：左右在 reach 以內，
 * 前後在「球員前方 contactAhead」到「身後 contactBehind」之間，而且不會太高。
 */
export const inContactZone = (player: Player, ball: Ball, params: GameParams): boolean => {
  const along = (ball.pos.y - player.pos.y) * forwardSign(player.side);
  return (
    Math.abs(ball.pos.x - player.pos.x) <= params.swing.reach &&
    along <= params.swing.contactAhead &&
    along >= -params.swing.contactBehind &&
    ball.pos.z <= params.swing.maxHeight
  );
};

/** 球員可以打這顆球：球在自己這一邊、正飛向自己，而且上一次不是自己打的 */
const canHit = (player: Player, ball: Ball, lastHitter: BallOwner | null): boolean => {
  const forward = forwardSign(player.side);
  return lastHitter !== player.id && ball.pos.y * forward < 0 && ball.vel.y * forward < 0;
};

/** 球正飛向這位球員，而且上一次不是他打的（還沒過網也算） */
const isBallIncoming = (player: Player, ball: Ball | null, lastHitter: BallOwner | null): boolean =>
  ball !== null && lastHitter !== player.id && ball.vel.y * forwardSign(player.side) < 0;

/** 球飛出這個範圍，或停在地上，就從場上移除 */
const BALL_AREA = { x: 20, y: 25 };
const STOPPED_SPEED = 0.5;

const isBallGone = (ball: Ball): boolean =>
  Math.abs(ball.pos.x) > BALL_AREA.x ||
  Math.abs(ball.pos.y) > BALL_AREA.y ||
  (isRolling(ball) && length2(vec2(ball.vel.x, ball.vel.y)) < STOPPED_SPEED);

/**
 * 前進一幀。
 * allowHits 是 false 時球員還是可以揮拍，但碰不到球（例如發球還沒落地，接發球者不能打）。
 */
export const stepRally = (
  state: RallyState,
  commands: Readonly<Record<PlayerId, PlayerCommand>>,
  params: GameParams,
  allowHits = true,
): RallyStepResult => {
  const events: RallyEvent[] = [];
  const frame = state.frame;
  const incoming = (id: PlayerId) =>
    isBallIncoming(state.players[id], state.ball, state.lastHitter);
  const players: Record<PlayerId, RallyPlayer> = {
    p1: stepRallyPlayer(state.players.p1, commands.p1, frame, params, events, incoming('p1')),
    p2: stepRallyPlayer(state.players.p2, commands.p2, frame, params, events, incoming('p2')),
  };
  let { ball, rng, lastHitter } = state;

  if (ball) {
    const r = stepBallInCourt(ball, DT, params.ball);
    ball = r.ball;
    if (r.net) events.push({ type: 'net', contact: r.net });
    if (r.bounce) events.push({ type: 'bounce', position: r.bounce });
  }

  for (const id of PLAYER_IDS) {
    const player = players[id];
    const swing = player.swing;
    if (!allowHits || !ball || !swing || swing.contacted) continue;
    if (!canHit(player, ball, lastHitter) || !inContactZone(player, ball, params)) continue;

    const hit: HitEvent = {
      frame,
      playerId: id,
      position: player.pos,
      shotType: swing.shotType,
      aim: swing.aim,
      timing: frame - swing.startFrame - params.swing.sweetFrame,
    };
    const result = applyHit(ball, hit, rng, params);
    ball = result.ball;
    rng = result.rng;
    lastHitter = id;
    players[id] = { ...player, swing: { ...swing, contacted: true } };
    events.push({ type: 'hit', playerId: id, quality: result.quality, hit });
  }

  if (ball && isBallGone(ball)) {
    ball = null;
    events.push({ type: 'ballGone' });
  }

  return { state: { frame: frame + 1, rng, players, ball, lastHitter }, events };
};

/**
 * 開發用的發球機：從對面的底線把球送向 target 這一邊，落點和速度有一點隨機。
 * 場上已經有球時會換成新的球。
 */
export const feedBall = (
  state: RallyState,
  target: PlayerId,
  params: GameParams,
): RallyStepResult => {
  const side = state.players[target].side;
  const toward = forwardSign(opposite(side));
  const r1 = randomRange(state.rng, -2, 2);
  const r2 = randomRange(r1.state, -2.5, 2.5);
  const r3 = randomRange(r2.state, 6, 9.5);
  const r4 = randomRange(r3.state, 16, 21);
  const from = vec3(r1.value, -toward * (COURT_HALF_LENGTH - 0.5), 1);
  const landing = vec2(r2.value, toward * r3.value);
  const vel = solveShot(from, landing, r4.value, params.ball);
  return {
    state: { ...state, rng: r4.state, ball: { pos: from, vel }, lastHitter: 'feeder' },
    events: [{ type: 'feed', target }],
  };
};
