import type { MatchPhase, Score, TimingQuality } from '@tennis/core';
import { t } from '../i18n';

/** 擊球時機的提示文字；timing 正的是太早，負的是太晚 */
export const timingLabel = (quality: TimingQuality, timing: number): string => {
  if (quality === 'perfect') return t.timing.perfect;
  const early = timing > 0;
  if (quality === 'good') return early ? t.timing.goodEarly : t.timing.goodLate;
  return early ? t.timing.poorEarly : t.timing.poorLate;
};

/**
 * 畫面上方顯示的比賽階段；對打中和發球飛行中不顯示（回傳空字串）。
 * 只把 core 的狀態換成文字，不判斷規則。
 */
export const phaseLabel = (phase: MatchPhase, score: Score): string => {
  const name = t.players;
  switch (phase.type) {
    case 'serveReady':
      return phase.serveNumber === 1
        ? t.match.serve(name[score.server])
        : t.match.secondServe(name[score.server]);
    case 'serve':
    case 'rally':
      return '';
    case 'dead': {
      const { outcome } = phase;
      if (outcome.type === 'let') return t.match.let;
      if (outcome.type === 'fault') return t.match.fault[outcome.reason];
      return t.match.point(name[outcome.winner], t.match.reason[outcome.reason]);
    }
    case 'matchOver':
      return t.match.matchOver(name[phase.winner]);
  }
};
