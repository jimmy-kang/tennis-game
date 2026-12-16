import { describe, expect, it } from 'vitest';
import { IDLE_COMMAND, type PlayerCommand } from './command';
import { DEFAULT_PARAMS } from './params';
import { aimFromMove, createRally, stepRally, swingProgress, type RallyState } from './rally';
import { vec2 } from './vector';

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
