import { describe, expect, it } from 'vitest';
import { parsePlayMode } from './mode';

describe('遊戲模式', () => {
  it('?mode=2p 是雙人', () => {
    expect(parsePlayMode('?mode=2p', false)).toBe('2p');
    expect(parsePlayMode('?debug=1&mode=2p', false)).toBe('2p');
  });

  it('沒有參數或不認得的值都是單人', () => {
    expect(parsePlayMode('', true)).toBe('solo');
    expect(parsePlayMode('?mode=3p', true)).toBe('solo');
    expect(parsePlayMode('?mode=2P', true)).toBe('solo');
  });

  it('練習模式只在開發模式有效，正式版當成單人', () => {
    expect(parsePlayMode('?mode=practice', true)).toBe('practice');
    expect(parsePlayMode('?mode=practice', false)).toBe('solo');
  });
});
