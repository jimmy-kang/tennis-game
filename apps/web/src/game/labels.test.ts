import { describe, expect, it } from 'vitest';
import { t } from '../i18n';
import { timingLabel } from './labels';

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
