import type { TimingQuality } from '@tennis/core';
import { t } from '../i18n';

/** 擊球時機的提示文字；timing 正的是太早，負的是太晚 */
export const timingLabel = (quality: TimingQuality, timing: number): string => {
  if (quality === 'perfect') return t.timing.perfect;
  const early = timing > 0;
  if (quality === 'good') return early ? t.timing.goodEarly : t.timing.goodLate;
  return early ? t.timing.poorEarly : t.timing.poorLate;
};
