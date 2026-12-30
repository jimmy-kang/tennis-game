import { describe, expect, it } from 'vitest';
import { IDLE_COMMAND, type PlayerCommand } from './command';
import { halfCourt, isInside } from './court';
import { DEFAULT_PARAMS } from './params';
import {
  aimFromMove,
  createRally,
  feedBall,
  stepRally,
  swingProgress,
  type RallyEvent,
  type RallyState,
} from './rally';
import { vec2, type Vec2 } from './vector';

const params = DEFAULT_PARAMS;

const run = (
  state: RallyState,
  frames: number,
  p1: PlayerCommand = IDLE_COMMAND,
  p2: PlayerCommand = IDLE_COMMAND,
) => {
  let s = state;
  for (let i = 0; i < frames; i += 1) s = stepRally(s, { p1, p2 }, params).state;
  return s;
};

describe('對打：球員和揮拍', () => {
  it('兩位球員分別站在近端和遠端底線後', () => {
    const s = createRally();
    expect(s.players.p1.pos.y).toBeLessThan(-11.885);
    expect(s.players.p2.pos.y).toBeGreaterThan(11.885);
  });

  it('依指令移動', () => {
    const s = run(createRally(), 30, { move: vec2(1, 0), shot: null });
    expect(s.players.p1.pos.x).toBeGreaterThan(1);
    expect(s.players.p2.pos.x).toBe(0);
  });

  it('按擊球鍵開始揮拍，揮拍結束後可以再揮', () => {
    const swing = { move: vec2(0, 0), shot: 'flat' as const };
    const r = stepRally(createRally(), { p1: swing, p2: IDLE_COMMAND }, params);
    expect(r.events).toEqual([{ type: 'swing', playerId: 'p1' }]);
    expect(r.state.players.p1.swing?.startFrame).toBe(0);

    const mid = run(r.state, 5);
    expect(swingProgress(mid.players.p1, mid.frame, params)).toBeCloseTo(6 / params.swing.frames);

    const done = run(r.state, params.swing.frames);
    expect(done.players.p1.swing).toBeNull();
  });

  it('揮拍中再按擊球鍵不會重新開始揮拍', () => {
    const swing = { move: vec2(0, 0), shot: 'flat' as const };
    let s = stepRally(createRally(), { p1: swing, p2: IDLE_COMMAND }, params).state;
    const r = stepRally(s, { p1: swing, p2: IDLE_COMMAND }, params);
    s = r.state;
    expect(r.events).toEqual([]);
    expect(s.players.p1.swing?.startFrame).toBe(0);
  });

  it('揮拍時移動比較慢', () => {
    const move = { move: vec2(1, 0), shot: null };
    const swingMove = { move: vec2(1, 0), shot: 'flat' as const };
    const walking = run(createRally(), 10, move);
    let s = stepRally(createRally(), { p1: swingMove, p2: IDLE_COMMAND }, params).state;
    s = run(s, 9, move);
    expect(s.players.p1.pos.x).toBeLessThan(walking.players.p1.pos.x);
  });

  it('瞄準方向：往對手的方向是深，兩邊的球員都一樣', () => {
    expect(aimFromMove(vec2(1, 1), 'near')).toEqual({ x: 1, depth: 1 });
    expect(aimFromMove(vec2(1, -1), 'far')).toEqual({ x: 1, depth: 1 });
    expect(aimFromMove(vec2(0, -1), 'near')).toEqual({ x: 0, depth: -1 });
  });
});

describe('對打：發球機和擊球', () => {
  const swingCmd: PlayerCommand = { move: vec2(0, 0), shot: 'flat' };

  /** 找出發球機的球飛到近端底線附近時的位置，讓球員站在那裡等 */
  const setup = (seed: number) => {
    const fed = feedBall(createRally(seed), 'p1', params).state;
    let ball = fed.ball;
    let s: RallyState = fed;
    while (ball && ball.pos.y > -11.5) {
      s = stepRally(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, params).state;
      ball = s.ball;
    }
    if (!ball) throw new Error('球不見了');
    const p1 = { ...fed.players.p1, pos: vec2(ball.pos.x, -12.2) };
    return { ...fed, players: { ...fed.players, p1 } };
  };

  /** 發球機送球後第 pressAt 幀按擊球鍵，回傳擊球事件和之後的落點 */
  const play = (start: RallyState, pressAt: number) => {
    let s = start;
    let hit: Extract<RallyEvent, { type: 'hit' }> | undefined;
    let whiff = false;
    let landing: Vec2 | undefined;
    for (let i = 0; i < 400 && s.ball; i += 1) {
      const r = stepRally(
        s,
        { p1: i === pressAt ? swingCmd : IDLE_COMMAND, p2: IDLE_COMMAND },
        params,
      );
      s = r.state;
      for (const e of r.events) {
        if (e.type === 'hit') hit = e;
        if (e.type === 'whiff') whiff = true;
        if (e.type === 'bounce' && hit && !landing) landing = e.position;
      }
    }
    return { hit, whiff, landing };
  };

  it('發球機把球送到指定球員的那一邊', () => {
    const r = feedBall(createRally(3), 'p1', params);
    expect(r.events).toEqual([{ type: 'feed', target: 'p1' }]);
    expect(r.state.ball?.pos.y).toBeGreaterThan(0);
    expect(r.state.ball?.vel.y).toBeLessThan(0);
    expect(r.state.lastHitter).toBe('feeder');
  });

  it('用發球機送球，抓對時機可以打出完美擊球，落在對方場地', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const start = setup(seed);
      const results = Array.from({ length: 150 }, (_, i) => play(start, i));
      const perfect = results.find((r) => r.hit?.quality === 'perfect');
      expect(perfect, `seed ${seed}`).toBeDefined();
      expect(perfect?.landing && isInside(perfect.landing, halfCourt('far'))).toBe(true);
    }
  });

  it('太早按會揮空', () => {
    const start = setup(1);
    expect(play(start, 0).whiff).toBe(true);
    expect(play(start, 0).hit).toBeUndefined();
  });

  it('場上沒有球時揮拍不算揮空', () => {
    let s = createRally(1);
    const events: RallyEvent[] = [];
    for (let i = 0; i < 60; i += 1) {
      const r = stepRally(s, { p1: i === 0 ? swingCmd : IDLE_COMMAND, p2: IDLE_COMMAND }, params);
      s = r.state;
      events.push(...r.events);
    }
    expect(events.some((e) => e.type === 'swing')).toBe(true);
    expect(events.some((e) => e.type === 'whiff')).toBe(false);
  });

  it('球不是飛向自己時揮拍不算揮空', () => {
    let s = feedBall(createRally(1), 'p1', params).state;
    let whiff = false;
    for (let i = 0; i < 60; i += 1) {
      const r = stepRally(s, { p1: IDLE_COMMAND, p2: i === 0 ? swingCmd : IDLE_COMMAND }, params);
      s = r.state;
      whiff ||= r.events.some((e) => e.type === 'whiff');
    }
    expect(whiff).toBe(false);
  });

  it('同一顆球只能打一次：一直按擊球鍵，也只會碰到球一次', () => {
    let s = setup(2);
    let hits = 0;
    for (let i = 0; i < 400 && s.ball; i += 1) {
      const r = stepRally(s, { p1: swingCmd, p2: IDLE_COMMAND }, params);
      s = r.state;
      hits += r.events.filter((e) => e.type === 'hit').length;
    }
    expect(hits).toBe(1);
  });

  it('球飛出場外很遠或停下來後會從場上移除', () => {
    let s = feedBall(createRally(4), 'p1', params).state;
    let gone = false;
    for (let i = 0; i < 60 * 30 && !gone; i += 1) {
      const r = stepRally(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, params);
      s = r.state;
      gone = r.events.some((e) => e.type === 'ballGone');
    }
    expect(gone).toBe(true);
    expect(s.ball).toBeNull();
  });

  it('球打到網子時發出 net 事件，球不會穿過去', () => {
    const start: RallyState = {
      ...createRally(1),
      ball: { pos: { x: 0, y: -3, z: 0.6 }, vel: { x: 0, y: 15, z: 0 } },
      lastHitter: 'p1',
    };
    let s = start;
    const events: RallyEvent[] = [];
    let crossed = false;
    for (let i = 0; i < 300 && s.ball; i += 1) {
      const r = stepRally(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, params);
      s = r.state;
      events.push(...r.events);
      if (s.ball && s.ball.pos.y > 0) crossed = true;
    }
    expect(events).toContainEqual({ type: 'net', contact: 'net' });
    expect(crossed).toBe(false);
  });

  it('同樣的 seed 和輸入，結果完全相同', () => {
    const a = play(setup(7), 40);
    const b = play(setup(7), 40);
    expect(a).toEqual(b);
  });
});
