// 電腦 AI，見 docs/spec/gameplay.md 的電腦 AI
//
// AI 也是一種輸入（架構原則 5）：只讀比賽狀態、輸出指令，不直接修改狀態。
// 放在 core 是為了讓伺服器也能跑同一份 AI（線上快速配對沒配到人時）。
// AI 自己的亂數放在 AiMemory 裡，不會影響比賽本身的亂數。
//
// 每一幀：
// - 輪到自己發球：等一下就發球，落點隨機
// - 球打過來：反應時間過後，模擬球的軌跡找擊球點，跑過去，在算好的時機揮拍（時機有誤差）
// - 其他時候：回到底線中間

import type { Ball } from './ball';
import { stepBallInCourt } from './collision';
import { IDLE_COMMAND, type PlayerCommand } from './command';
import { COURT_HALF_LENGTH, forwardSign, type Side } from './court';
import type { PlayerId } from './hit';
import type { MatchState } from './match';
import { clamp } from './math';
import type { GameParams } from './params';
import { movementBounds } from './player';
import { createRng, nextRandom, randomRange, type RngState } from './random';
import { inContactZone, type RallyPlayer } from './rally';
import { DT } from './time';
import { length2, normalize2, scale2, sub2, vec2, type Vec2 } from './vector';

export type AiMemory = Readonly<{
  rng: RngState;
  /** 上一幀球是不是正飛向自己；從 false 變 true 代表對方剛打過來一顆新的球 */
  incoming: boolean;
  /** 這一球開始反應（開始移動）的幀 */
  reactFrame: number;
  /** 這一球揮拍時機的誤差（幀）；正的是太早 */
  timingError: number;
  /** 這一球要瞄準的方向（就是揮拍時按著的方向鍵） */
  aim: Vec2;
  /** 這一球是不是已經揮過拍 */
  swung: boolean;
  /** 進入發球準備的幀；不是自己發球時是 null */
  serveReadyFrame: number | null;
}>;

export type AiResult = Readonly<{ command: PlayerCommand; memory: AiMemory }>;

export const createAiMemory = (seed: number): AiMemory => ({
  rng: createRng(seed),
  incoming: false,
  reactFrame: 0,
  timingError: 0,
  aim: vec2(0, 0),
  swung: false,
  serveReadyFrame: null,
});

/** 往前模擬幾幀找擊球點 */
const LOOKAHEAD_FRAMES = 180;

/** 預測的擊球計畫：站到 stand，在第 contactFrame 幀碰到球 */
type ContactPlan = Readonly<{ stand: Vec2; contactFrame: number }>;

/**
 * 模擬球接下來的軌跡，找出落地彈起之後、高度適合擊球的位置，
 * 再算出站在那裡時球第一次進入擊球範圍的幀。找不到（例如球會出界很遠）回傳 undefined。
 */
export const planContact = (
  state: MatchState,
  id: PlayerId,
  params: GameParams,
): ContactPlan | undefined => {
  const { rally } = state;
  const player = rally.players[id];
  if (!rally.ball) return undefined;
  const forward = forwardSign(player.side);
  const bounds = movementBounds(player.side, params.player);
  const ap = params.ai;

  // 1. 模擬球接下來的軌跡，記下每一幀球的位置，以及那時是不是已經在自己這一邊落地過
  const path: { ball: Ball; bounced: boolean }[] = [{ ball: rally.ball, bounced: false }];
  const backY = forward === 1 ? bounds.minY : bounds.maxY;
  let ball = rally.ball;
  // 對打中球已經在自己這一邊落地過（bounces 是 1）時，從一開始就算落地過
  let bounced = state.phase.type === 'rally' && state.phase.bounces > 0 && ball.pos.y * forward < 0;
  path[0] = { ball, bounced };
  for (let i = 0; i < LOOKAHEAD_FRAMES; i += 1) {
    const r = stepBallInCourt(ball, DT, params.ball);
    ball = r.ball;
    if (r.bounce && r.bounce.y * forward < 0) bounced = true;
    path.push({ ball, bounced });
    // 球飛到可以移動的範圍後面之後就不用再看了
    if ((ball.pos.y - backY) * forward < -1) break;
  }

  // 2. 找擊球點和站的位置：球在身體側邊、稍微前面一點，站的位置要在可以移動的範圍內。
  //    最好是落地彈起、降到 contactHeight 以下的位置；
  //    球彈得太高，降下來時已經跑不到的話，就退到最後還碰得到的位置打高一點的球
  const standFor = (p: Ball): Vec2 =>
    vec2(p.pos.x - ap.sideOffset, p.pos.y - forward * ap.frontOffset);
  const reachable = (v: Vec2): boolean =>
    v.x >= bounds.minX && v.x <= bounds.maxX && v.y >= bounds.minY && v.y <= bounds.maxY;
  let ideal: Vec2 | undefined;
  let fallback: Vec2 | undefined;
  for (const p of path) {
    if (!p.bounced) continue;
    const v = standFor(p.ball);
    if (!reachable(v)) continue;
    if (p.ball.vel.z <= 0 && p.ball.pos.z <= ap.contactHeight) {
      ideal = v;
      break;
    }
    if (p.ball.pos.z <= params.swing.maxHeight - 0.2) fallback = v;
  }
  const target = ideal ?? fallback;
  if (!target) return undefined;
  const stand = vec2(
    clamp(target.x, bounds.minX, bounds.maxX),
    clamp(target.y, bounds.minY, bounds.maxY),
  );

  // 3. 站在那裡時，球第一次進入擊球範圍的幀（發球要等落地才能打）
  const standing: RallyPlayer = { ...player, pos: stand };
  const mustBounce = state.phase.type === 'serve';
  for (const [i, p] of path.entries()) {
    const canHitNow = p.ball.pos.y * forward < 0 && p.ball.vel.y * forward < 0;
    if ((!mustBounce || p.bounced) && canHitNow && inContactZone(standing, p.ball, params)) {
      return { stand, contactFrame: rally.frame + i };
    }
  }
  return { stand, contactFrame: rally.frame + path.length - 1 };
};

/** 往 target 移動；距離很近時停下來。speed 是 0–1，指令的長度就是速度的比例 */
const moveToward = (pos: Vec2, target: Vec2, deadzone: number, speed: number): Vec2 => {
  const d = sub2(target, pos);
  return length2(d) <= deadzone ? vec2(0, 0) : scale2(normalize2(d), speed);
};

/** 對打中沒有球要接時站的位置：底線後面的中間 */
const homePosition = (side: Side, params: GameParams): Vec2 =>
  vec2(0, -forwardSign(side) * (COURT_HALF_LENGTH + params.ai.homeBehind));

/** 球是不是正飛向 id，而且上一次不是 id 打的 */
const isIncoming = (state: MatchState, id: PlayerId): boolean => {
  const { ball, lastHitter, players } = state.rally;
  return ball !== null && lastHitter !== id && ball.vel.y * forwardSign(players[id].side) < 0;
};

/** 抽一個 -1、0、1 */
const pickDirection = (rng: RngState): { value: -1 | 0 | 1; state: RngState } => {
  const r = nextRandom(rng);
  return { value: r.value < 1 / 3 ? -1 : r.value < 2 / 3 ? 0 : 1, state: r.state };
};

/** 決定這一幀的指令 */
export const decideAi = (
  state: MatchState,
  id: PlayerId,
  memory: AiMemory,
  params: GameParams,
): AiResult => {
  const { phase, rally, score } = state;
  const player = rally.players[id];
  const ap = params.ai;
  const frame = rally.frame;

  // 發球：進入發球準備後等 serveDelay 幀，隨機選外角、中間、內角
  if (phase.type === 'serveReady') {
    const base = { ...memory, incoming: false, swung: false };
    if (score.server !== id)
      return { command: IDLE_COMMAND, memory: { ...base, serveReadyFrame: null } };
    const readyFrame = memory.serveReadyFrame ?? frame;
    if (frame - readyFrame < ap.serveDelay || player.swing) {
      return { command: IDLE_COMMAND, memory: { ...base, serveReadyFrame: readyFrame } };
    }
    const dir = pickDirection(memory.rng);
    return {
      command: { move: vec2(dir.value, 0), shot: 'flat' },
      memory: { ...base, rng: dir.state, serveReadyFrame: null },
    };
  }

  if (phase.type !== 'serve' && phase.type !== 'rally') {
    return { command: IDLE_COMMAND, memory: { ...memory, incoming: false, serveReadyFrame: null } };
  }

  const incoming = isIncoming(state, id);
  let mem: AiMemory = { ...memory, incoming, serveReadyFrame: null };

  // 對方剛打過來一顆新的球：決定反應時間、揮拍誤差和要瞄準的方向
  if (incoming && !memory.incoming) {
    const reaction = randomRange(mem.rng, ap.reactionFrames, ap.reactionFrames + ap.reactionJitter);
    const timing = randomRange(reaction.state, -ap.timingJitter, ap.timingJitter);
    const aimX = pickDirection(timing.state);
    const deep = nextRandom(aimX.state);
    mem = {
      ...mem,
      rng: deep.state,
      reactFrame: frame + Math.round(reaction.value),
      timingError: Math.round(timing.value),
      // 往對手的方向是深：簡單難度大多打中間偏深
      aim: vec2(aimX.value, (deep.value < ap.deepRate ? 1 : 0) * forwardSign(player.side)),
      swung: false,
    };
  }

  if (!incoming) {
    return {
      command: {
        move: moveToward(
          player.pos,
          homePosition(player.side, params),
          ap.deadzone,
          ap.speedFactor,
        ),
        shot: null,
      },
      memory: mem,
    };
  }

  // 反應時間還沒到：先不動
  if (frame < mem.reactFrame) return { command: IDLE_COMMAND, memory: mem };

  const plan = planContact(state, id, params);
  if (!plan) return { command: IDLE_COMMAND, memory: mem };

  // 在「碰到球的幀 - 最佳時機」按下擊球鍵，加上誤差
  const swingFrame = plan.contactFrame - params.swing.sweetFrame - mem.timingError;
  if (!mem.swung && !player.swing && frame >= swingFrame) {
    return { command: { move: mem.aim, shot: 'flat' }, memory: { ...mem, swung: true } };
  }
  return {
    command: { move: moveToward(player.pos, plan.stand, ap.deadzone, ap.speedFactor), shot: null },
    memory: mem,
  };
};
