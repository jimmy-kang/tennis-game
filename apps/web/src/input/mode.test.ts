import { describe, expect, it } from 'vitest';
import { parsePlayMode } from './mode';

describe('遊戲模式', () => {
  it('?mode=2p 是雙人', () => {
    expect(parsePlayMode('?mode=2p')).toBe('2p');
    expect(parsePlayMode('?debug=1&mode=2p')).toBe('2p');
  });

  it('沒有參數或不認得的值都是單人', () => {
    expect(parsePlayMode('')).toBe('solo');
    expect(parsePlayMode('?mode=3p')).toBe('solo');
    expect(parsePlayMode('?mode=2P')).toBe('solo');
  });
});
