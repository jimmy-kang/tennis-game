// 時間以「第幾幀」計算，物理使用固定時間步長，見 docs/spec/architecture.md 的架構原則 2

/** 每秒幾幀 */
export const FPS = 60;
/** 一幀的秒數 */
export const DT = 1 / FPS;
/** 一幀的毫秒數 */
export const FRAME_MS = 1000 / FPS;

export const secondsToFrames = (seconds: number): number => Math.round(seconds * FPS);
export const framesToSeconds = (frames: number): number => frames / FPS;

export type FixedStepResult = Readonly<{ steps: number; accumulatorMs: number }>;

/**
 * 固定時間步長：把畫面實際經過的時間累積起來，換算成這次要跑幾幀。
 * 不管畫面更新率是 30、60 還是 144，遊戲每秒都跑 60 幀，速度不變。
 * 一次最多跑 maxSteps 幀（例如分頁切到背景再回來），超過的時間直接丟掉，避免卡住。
 */
export const advanceFixedStep = (
  accumulatorMs: number,
  elapsedMs: number,
  maxSteps = 5,
): FixedStepResult => {
  const total = accumulatorMs + Math.max(0, elapsedMs);
  const steps = Math.floor(total / FRAME_MS);
  if (steps > maxSteps) return { steps: maxSteps, accumulatorMs: 0 };
  return { steps, accumulatorMs: total - steps * FRAME_MS };
};
