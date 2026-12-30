import { createMatch, type MatchPhase } from '@tennis/core';
import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { phaseLabel, timingLabel } from './labels';

describe('擊球時機的提示文字', () => {
  it('完美不分早晚', () => {
    expect(timingLabel('perfect', 2)).toBe(t.timing.perfect);
    expect(timingLabel('perfect', -2)).toBe(t.timing.perfect);
  });

  it('正的是早、負的是晚', () => {
    expect(timingLabel('good', 3)).toBe(t.timing.goodEarly);
    expect(timingLabel('good', -3)).toBe(t.timing.goodLate);
    expect(timingLabel('poor', 6)).toBe(t.timing.poorEarly);
    expect(timingLabel('poor', -6)).toBe(t.timing.poorLate);
  });
});

describe('比賽階段的文字', () => {
  const score = createMatch().score;
  const label = (phase: MatchPhase) => phaseLabel(phase, score);

  it('發球準備時顯示誰發球、是不是二發', () => {
    expect(label({ type: 'serveReady', serveNumber: 1 })).toBe(t.match.serve(t.players.p1));
    expect(label({ type: 'serveReady', serveNumber: 2 })).toBe(t.match.secondServe(t.players.p1));
  });

  it('發球和對打中不顯示', () => {
    expect(label({ type: 'serve', serveNumber: 1, touchedNet: false })).toBe('');
    expect(label({ type: 'rally', bounces: 0, touchedNet: false })).toBe('');
  });

  it('死球時顯示失誤、重發或誰得分和原因', () => {
    const dead = (outcome: Extract<MatchPhase, { type: 'dead' }>['outcome']) =>
      label({ type: 'dead', outcome, serveNumber: 1, resumeFrame: 0 });
    expect(dead({ type: 'fault', reason: 'out' })).toBe(t.match.fault.out);
    expect(dead({ type: 'fault', reason: 'net' })).toBe(t.match.fault.net);
    expect(dead({ type: 'let' })).toBe(t.match.let);
    expect(dead({ type: 'point', winner: 'p2', reason: 'doubleFault' })).toBe(
      t.match.point(t.players.p2, t.match.reason.doubleFault),
    );
    expect(dead({ type: 'point', winner: 'p1', reason: 'doubleBounce' })).toBe(
      t.match.point(t.players.p1, t.match.reason.doubleBounce),
    );
  });

  it('比賽結束時顯示贏家', () => {
    expect(label({ type: 'matchOver', winner: 'p2' })).toBe(t.match.matchOver(t.players.p2));
  });
});
