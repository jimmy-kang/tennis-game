// 對打：球員的移動和揮拍，每幀用指令更新一次
//
// 這裡只有「沒有規則的對打」：比賽流程和計分在 1.7、2.10 接上。

import type { PlayerCommand } from './command';
import { forwardSign, type Side } from './court';
import type { Aim, PlayerId, ShotType } from './hit';
import type { GameParams } from './params';
import { createPlayer, stepPlayer, type Player } from './player';
import { DT } from './time';
import { vec2 } from './vector';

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

export type RallyState = Readonly<{
  frame: number;
  players: Readonly<Record<PlayerId, RallyPlayer>>;
}>;

export type RallyEvent = Readonly<{ type: 'swing'; playerId: PlayerId }>;

export type RallyStepResult = Readonly<{ state: RallyState; events: readonly RallyEvent[] }>;

export const PLAYER_IDS: readonly PlayerId[] = ['p1', 'p2'];

/** 玩家 1 在近端、玩家 2 在遠端，都站在底線後面 */
export const createRally = (): RallyState => ({
  frame: 0,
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
): RallyPlayer => {
  let swing = player.swing;
  if (swing && frame - swing.startFrame >= params.swing.frames) swing = null;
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

/** 前進一幀 */
export const stepRally = (
  state: RallyState,
  commands: Readonly<Record<PlayerId, PlayerCommand>>,
  params: GameParams,
): RallyStepResult => {
  const events: RallyEvent[] = [];
  const frame = state.frame;
  const players = {
    p1: stepRallyPlayer(state.players.p1, commands.p1, frame, params, events),
    p2: stepRallyPlayer(state.players.p2, commands.p2, frame, params, events),
  };
  return { state: { frame: frame + 1, players }, events };
};
