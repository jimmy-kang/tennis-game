import { describe, expect, it } from 'vitest';
import { IDLE_COMMAND, type PlayerCommand } from './command';
import { COURT_HALF_LENGTH, COURT_HALF_WIDTH, netHeightAt, serviceBox } from './court';
import { solveShot, type PlayerId } from './hit';
import { createMatch, stepMatch, type MatchEvent, type MatchPhase, type MatchState } from './match';
import { DEFAULT_PARAMS, type GameParams } from './params';
import { vec2, vec3 } from './vector';

/** 發球沒有誤差，一定落在發球區中央 */
const accurate: GameParams = {
  ...DEFAULT_PARAMS,
  serve: { ...DEFAULT_PARAMS.serve, firstSpread: 0, secondSpread: 0 },
};
/** 發球一定太長，每一發都失誤 */
const long: GameParams = { ...accurate, serve: { ...accurate.serve, depth: 9 } };

const SHOT: PlayerCommand = { move: vec2(0, 0), shot: 'flat' };

/**
 * 跑到下一分開始（回到發球準備）或比賽結束。
 * 發球者在發球準備時按一次擊球鍵，接發球者都不動。
 */
const playPoint = (start: MatchState, params: GameParams) => {
  let s = start;
  const events: MatchEvent[] = [];
  for (let i = 0; i < 2000; i += 1) {
    const server = s.score.server;
    const serving = s.phase.type === 'serveReady' && !s.rally.players[server].swing;
    const commands = {
      p1: serving && server === 'p1' ? SHOT : IDLE_COMMAND,
      p2: serving && server === 'p2' ? SHOT : IDLE_COMMAND,
    };
    const r = stepMatch(s, commands, params);
    s = r.state;
    events.push(...r.events);
    const pointOver = events.some((e) => e.type === 'pointWon' || e.type === 'let');
    if (pointOver && (s.phase.type === 'serveReady' || s.phase.type === 'matchOver')) break;
  }
  return { state: s, events };
};

/** 讓 winner 贏一分：winner 發球時發好球（對方沒接），對方發球時雙發失誤 */
const pointTo = (s: MatchState, winner: PlayerId) =>
  playPoint(s, s.score.server === winner ? accurate : long);

/** 直接把比賽放到對打中：lastHitter 剛把球從 from 打向 target */
const inRally = (
  hitter: PlayerId,
  from: { x: number; y: number; z: number },
  target: { x: number; y: number },
  speed = 20,
): MatchState => {
  const m = createMatch();
  const vel = solveShot(
    vec3(from.x, from.y, from.z),
    vec2(target.x, target.y),
    speed,
    accurate.ball,
  );
  return {
    ...m,
    rally: { ...m.rally, ball: { pos: vec3(from.x, from.y, from.z), vel }, lastHitter: hitter },
    phase: { type: 'rally', bounces: 0, touchedNet: false, afterServe: false },
  };
};

const pointWon = (events: readonly MatchEvent[]) =>
  events.find((e): e is Extract<MatchEvent, { type: 'pointWon' }> => e.type === 'pointWon');

describe('發球', () => {
  it('一開始是玩家 1 發第一發，站在 Deuce 側的底線後面', () => {
    const m = createMatch();
    expect(m.phase).toEqual({ type: 'serveReady', serveNumber: 1 });
    expect(m.score.server).toBe('p1');
    expect(m.rally.players.p1.pos.x).toBeGreaterThan(0);
    expect(m.rally.players.p1.pos.y).toBeLessThan(-COURT_HALF_LENGTH);
    // 接發球者站在對角
    expect(m.rally.players.p2.pos.x).toBeLessThan(0);
  });

  it('發球準備時，發球者只能沿著底線左右移動', () => {
    let s = createMatch();
    const up: PlayerCommand = { move: vec2(1, 1), shot: null };
    for (let i = 0; i < 120; i += 1) s = stepMatch(s, { p1: up, p2: IDLE_COMMAND }, accurate).state;
    expect(s.phase.type).toBe('serveReady');
    expect(s.rally.players.p1.pos.y).toBeLessThan(-COURT_HALF_LENGTH);
    expect(s.rally.players.p1.pos.x).toBeGreaterThan(1);
  });

  it('發球準備時，發球者左右移動的速度和平常一樣快，最多走到邊線', () => {
    let s = createMatch();
    const right: PlayerCommand = { move: vec2(1, 0), shot: null };
    for (let i = 0; i < 20; i += 1)
      s = stepMatch(s, { p1: right, p2: IDLE_COMMAND }, accurate).state;
    // 20 幀（1/3 秒）至少走 1.2m
    expect(s.rally.players.p1.pos.x).toBeGreaterThan(2.2);
    for (let i = 0; i < 120; i += 1)
      s = stepMatch(s, { p1: right, p2: IDLE_COMMAND }, accurate).state;
    expect(s.rally.players.p1.pos.x).toBeCloseTo(COURT_HALF_WIDTH);
    // 也不能跑到中線另一邊
    const left: PlayerCommand = { move: vec2(-1, 0), shot: null };
    for (let i = 0; i < 200; i += 1)
      s = stepMatch(s, { p1: left, p2: IDLE_COMMAND }, accurate).state;
    expect(s.rally.players.p1.pos.x).toBeGreaterThan(0);
  });

  it('按擊球鍵就發球，好球落在對角的發球區', () => {
    const { events } = playPoint(createMatch(), accurate);
    expect(events).toContainEqual({ type: 'serve', playerId: 'p1', serveNumber: 1 });
    expect(events.some((e) => e.type === 'fault')).toBe(false);
    const bounce = events.find((e) => e.type === 'bounce');
    const box = serviceBox('far', 'deuce');
    expect(bounce?.type === 'bounce' && bounce.position.x).toBeLessThan(box.maxX);
    expect(bounce?.type === 'bounce' && bounce.position.y).toBeLessThan(box.maxY);
  });

  it('接發球者沒碰到發球，發球者得分（Ace）', () => {
    const { state, events } = playPoint(createMatch(), accurate);
    expect(pointWon(events)).toEqual({ type: 'pointWon', winner: 'p1', reason: 'ace' });
    expect(state.score.points).toEqual({ p1: 1, p2: 0 });
  });

  it('第一發失誤之後二發', () => {
    let s = createMatch();
    const events: MatchEvent[] = [];
    for (let i = 0; i < 400 && events.filter((e) => e.type === 'fault').length < 1; i += 1) {
      const serving = s.phase.type === 'serveReady' && !s.rally.players.p1.swing;
      const r = stepMatch(s, { p1: serving ? SHOT : IDLE_COMMAND, p2: IDLE_COMMAND }, long);
      s = r.state;
      events.push(...r.events);
    }
    expect(events).toContainEqual({ type: 'fault', reason: 'out', serveNumber: 1 });
    for (let i = 0; i < 200 && s.phase.type === 'dead'; i += 1) {
      s = stepMatch(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, long).state;
    }
    expect(s.phase).toEqual({ type: 'serveReady', serveNumber: 2 });
    expect(s.score.points).toEqual({ p1: 0, p2: 0 });
  });

  it('雙發失誤會給對方得分', () => {
    const { state, events } = playPoint(createMatch(), long);
    expect(events.filter((e) => e.type === 'fault')).toHaveLength(2);
    expect(pointWon(events)).toEqual({ type: 'pointWon', winner: 'p2', reason: 'doubleFault' });
    expect(state.score.points).toEqual({ p1: 0, p2: 1 });
    expect(state.phase).toEqual({ type: 'serveReady', serveNumber: 1 });
  });

  /** 發球擦網：球貼著球網上緣過去，落在 target 附近 */
  const cordServe = (landX: number): MatchState => {
    const m = createMatch();
    const z = netHeightAt(landX) + 0.02;
    return {
      ...m,
      rally: {
        ...m.rally,
        ball: { pos: vec3(landX, -0.1, z), vel: vec3(0, 20, 0) },
        lastHitter: 'p1',
      },
      phase: { type: 'serve', serveNumber: 1, touchedNet: false },
    };
  };

  it('擦網落在正確發球區會重發，比分不變、還是第一發', () => {
    const { state, events } = playPoint(cordServe(-1.5), accurate);
    expect(events).toContainEqual({ type: 'net', contact: 'cord' });
    expect(events).toContainEqual({ type: 'let' });
    expect(state.score.points).toEqual({ p1: 0, p2: 0 });
    expect(state.phase).toEqual({ type: 'serveReady', serveNumber: 1 });
  });

  it('擦網落在錯的發球區是失誤，不是重發', () => {
    let s = cordServe(1.5);
    const events: MatchEvent[] = [];
    for (let i = 0; i < 200 && s.phase.type === 'serve'; i += 1) {
      const r = stepMatch(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, accurate);
      s = r.state;
      events.push(...r.events);
    }
    expect(events.some((e) => e.type === 'let')).toBe(false);
    expect(events).toContainEqual({ type: 'fault', reason: 'out', serveNumber: 1 });
  });

  it('發球掛網是失誤', () => {
    const m = createMatch();
    const s: MatchState = {
      ...m,
      rally: {
        ...m.rally,
        ball: { pos: vec3(-1, -0.1, 0.5), vel: vec3(0, 20, 0) },
        lastHitter: 'p1',
      },
      phase: { type: 'serve', serveNumber: 1, touchedNet: false },
    };
    const r = stepMatch(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, accurate);
    expect(r.events).toContainEqual({ type: 'fault', reason: 'net', serveNumber: 1 });
    expect(r.state.phase.type).toBe('dead');
  });
});

describe('對打的判定', () => {
  const run = (start: MatchState) => {
    let s = start;
    const events: MatchEvent[] = [];
    for (let i = 0; i < 600 && s.phase.type === 'rally'; i += 1) {
      const r = stepMatch(s, { p1: IDLE_COMMAND, p2: IDLE_COMMAND }, accurate);
      s = r.state;
      events.push(...r.events);
    }
    return pointWon(events);
  };

  it('打出界：擊球者失分', () => {
    expect(run(inRally('p1', { x: 0, y: -10, z: 1 }, { x: 0, y: 13 }))).toEqual({
      type: 'pointWon',
      winner: 'p2',
      reason: 'out',
    });
    expect(run(inRally('p1', { x: 0, y: -10, z: 1 }, { x: 5, y: 8 }))?.reason).toBe('out');
  });

  it('落在界內，對方沒接到就是擊球者得分', () => {
    // 壓線算界內在 collision.test.ts 測試；這裡用離底線 0.3m 的球，避免落點計算的誤差
    expect(
      run(inRally('p1', { x: 0, y: -10, z: 1 }, { x: 0, y: COURT_HALF_LENGTH - 0.3 })),
    ).toEqual({
      type: 'pointWon',
      winner: 'p1',
      reason: 'doubleBounce',
    });
  });

  it('掛網：擊球者失分', () => {
    const m = inRally('p2', { x: 0, y: 3, z: 0.5 }, { x: 0, y: -8 });
    const ball = { pos: vec3(0, 3, 0.5), vel: vec3(0, -15, 0) };
    expect(run({ ...m, rally: { ...m.rally, ball } })).toEqual({
      type: 'pointWon',
      winner: 'p1',
      reason: 'net',
    });
  });

  it('兩跳：沒接到的人失分', () => {
    expect(run(inRally('p2', { x: 0, y: 10, z: 1 }, { x: 1, y: -8 }))).toEqual({
      type: 'pointWon',
      winner: 'p2',
      reason: 'doubleBounce',
    });
  });

  it('可以截擊：球落地前打回去，比賽繼續', () => {
    // 玩家 2 站在網前，球飛過網後還沒落地就揮拍
    const m = inRally('p1', { x: 0, y: -10, z: 1 }, { x: 0, y: 9 });
    let s: MatchState = {
      ...m,
      rally: {
        ...m.rally,
        players: { ...m.rally.players, p2: { ...m.rally.players.p2, pos: vec2(0, 3.5) } },
      },
    };
    const events: MatchEvent[] = [];
    for (let i = 0; i < 200 && !events.some((e) => e.type === 'hit'); i += 1) {
      const r = stepMatch(s, { p1: IDLE_COMMAND, p2: SHOT }, accurate);
      s = r.state;
      events.push(...r.events);
    }
    expect(events.some((e) => e.type === 'hit' && e.playerId === 'p2')).toBe(true);
    expect(events.some((e) => e.type === 'bounce')).toBe(false);
    expect(s.phase).toEqual({ type: 'rally', bounces: 0, touchedNet: false, afterServe: false });
  });
});

describe('一整局和一整盤', () => {
  it('可以用程式模擬一整局，比分正確', () => {
    let s = createMatch();
    const winners: PlayerId[] = ['p1', 'p2', 'p1', 'p1', 'p2', 'p1'];
    const expected = [
      [1, 0],
      [1, 1],
      [2, 1],
      [3, 1],
      [3, 2],
    ];
    winners.forEach((w, i) => {
      s = pointTo(s, w).state;
      const e = expected[i];
      if (e) expect([s.score.points.p1, s.score.points.p2], `第 ${i + 1} 分`).toEqual(e);
    });
    // 4:2 贏得這一局；換玩家 2 發球，第 1 局之後換場
    expect(s.score.games).toEqual({ p1: 1, p2: 0 });
    expect(s.score.points).toEqual({ p1: 0, p2: 0 });
    expect(s.score.server).toBe('p2');
    expect(s.score.sides).toEqual({ p1: 'far', p2: 'near' });
    expect(s.rally.players.p1.side).toBe('far');
    expect(s.rally.players.p1.pos.y).toBeGreaterThan(COURT_HALF_LENGTH);
    expect(s.phase).toEqual({ type: 'serveReady', serveNumber: 1 });
  });

  it('換場之後發球和判定也正確：玩家 2 在近端發球得分', () => {
    let s = createMatch();
    for (let i = 0; i < 4; i += 1) s = pointTo(s, 'p1').state;
    expect(s.score.sides.p2).toBe('near');
    const { state, events } = pointTo(s, 'p2');
    expect(pointWon(events)?.reason).toBe('ace');
    expect(state.score.points).toEqual({ p1: 0, p2: 1 });
  });

  it('打完一盤後比賽結束，之後比分不再改變', () => {
    let s = createMatch();
    const events: MatchEvent[] = [];
    for (let i = 0; i < 16 && s.phase.type !== 'matchOver'; i += 1) {
      const r = pointTo(s, 'p1');
      s = r.state;
      events.push(...r.events);
    }
    expect(s.score.games).toEqual({ p1: 4, p2: 0 });
    expect(s.phase).toEqual({ type: 'matchOver', winner: 'p1' });
    expect(events.at(-1)).toEqual({ type: 'matchOver', winner: 'p1' });

    const after = playPoint(s, accurate).state;
    expect(after.score).toEqual(s.score);
  });

  it('同樣的 seed 和輸入，結果完全相同', () => {
    const a = playPoint(createMatch(), DEFAULT_PARAMS);
    const b = playPoint(createMatch(), DEFAULT_PARAMS);
    expect(a.events).toEqual(b.events);
    expect(a.state).toEqual(b.state);
  });
});

describe('發球的失誤率', () => {
  /** 預設參數下發很多球，算出失誤的比例 */
  const faultRate = (serveNumber: 1 | 2): number => {
    let faults = 0;
    const n = 200;
    for (let seed = 1; seed <= n; seed += 1) {
      let s: MatchState = createMatch({ seed, firstServer: 'p1', score: { gamesToWinSet: 4 } });
      const phase: MatchPhase = { type: 'serveReady', serveNumber };
      s = { ...s, phase };
      for (let i = 0; i < 300; i += 1) {
        const serving = s.phase.type === 'serveReady' && !s.rally.players.p1.swing;
        const r = stepMatch(
          s,
          { p1: serving ? SHOT : IDLE_COMMAND, p2: IDLE_COMMAND },
          DEFAULT_PARAMS,
        );
        s = r.state;
        if (r.events.some((e) => e.type === 'fault')) faults += 1;
        if (s.phase.type === 'rally' || s.phase.type === 'dead') break;
      }
    }
    return faults / n;
  };

  it('一發容易失誤，二發比較穩', () => {
    const first = faultRate(1);
    const second = faultRate(2);
    expect(first).toBeGreaterThan(0.15);
    expect(first).toBeLessThan(0.6);
    expect(second).toBeLessThan(0.15);
    expect(second).toBeLessThan(first);
  });
});
