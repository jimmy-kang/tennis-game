import type { MatchPhase, Score, TimingQuality } from '@tennis/core';
import { t, type PlayerNames } from '../i18n';

/** 擊球時機的提示文字；timing 正的是太早，負的是太晚 */
export const timingLabel = (quality: TimingQuality, timing: number): string => {
  if (quality === 'perfect') return t.timing.perfect;
  const early = timing > 0;
  if (quality === 'good') return early ? t.timing.goodEarly : t.timing.goodLate;
  return early ? t.timing.poorEarly : t.timing.poorLate;
};

/**
 * 球網上方顯示的比賽階段；對打中、發球飛行中、得分時不顯示（回傳空字串）。
 * 得分和原因由 React 的記分板顯示（2.6）。只把 core 的狀態換成文字，不判斷規則。
 */
export const phaseLabel = (
  phase: MatchPhase,
  score: Score,
  name: PlayerNames = t.players,
): string => {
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
      return '';
    }
    case 'matchOver':
      return t.match.matchOver(name[phase.winner]);
  }
};
