import { describe, expect, it } from 'vitest';
import { playerNames, t } from '.';

describe('球員名稱', () => {
  it('單人時玩家 2 是電腦，雙人和練習時是玩家 2', () => {
    expect(playerNames('solo')).toEqual({ p1: t.players.p1, p2: t.players.computer });
    expect(playerNames('2p')).toEqual({ p1: t.players.p1, p2: t.players.p2 });
    expect(playerNames('practice').p2).toBe(t.players.p2);
  });
});
