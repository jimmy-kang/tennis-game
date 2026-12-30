import {
  createRally,
  feedBall,
  stepRally,
  type GameParams,
  type PlayerId,
  type RallyState,
} from '@tennis/core';
import type { InputSource } from '../../input/InputSource';
import { CourtScene } from './CourtScene';

/** 練習的設定，可以在 Tweakpane 裡即時修改 */
export type PracticeSettings = {
  /** 場上沒有球時，發球機自動送球 */
  autoFeed: boolean;
  /** 發球機送球給誰；alternate 是兩位玩家輪流 */
  feedTarget: PlayerId | 'alternate';
};

export type PracticeSceneData = Readonly<{
  inputs: Readonly<Record<PlayerId, InputSource>>;
  params: GameParams;
  settings: PracticeSettings;
  /** 這一幀有沒有按發球機的鍵 */
  consumeFeedRequest: () => boolean;
  /** 每次畫面更新後呼叫，例如開發模式的面板顯示 core 的狀態 */
  onFrame?: (state: RallyState) => void;
}>;

/** 球不見之後，等多久發球機自動送下一顆（幀） */
const AUTO_FEED_DELAY = 60;

/**
 * 開發用的練習：沒有規則和計分，發球機從對面送球過來，用來測試擊球手感。
 * 只在開發模式使用（?mode=practice）。
 */
export class PracticeScene extends CourtScene {
  private sceneData!: PracticeSceneData;
  private state: RallyState = createRally();
  private noBallFrames = 0;
  private lastFeedTarget: PlayerId = 'p2';

  constructor() {
    super('PracticeScene');
  }

  protected get rally(): RallyState {
    return this.state;
  }

  init(data: PracticeSceneData): void {
    this.sceneData = data;
    this.resetView(data.params);
    this.state = createRally();
    this.noBallFrames = AUTO_FEED_DELAY;
    this.lastFeedTarget = 'p2';
  }

  protected tick(): void {
    const { inputs, params, settings } = this.sceneData;
    const wantsFeed = this.sceneData.consumeFeedRequest();
    if (wantsFeed || (settings.autoFeed && this.noBallFrames >= AUTO_FEED_DELAY)) {
      const target =
        settings.feedTarget === 'alternate'
          ? this.lastFeedTarget === 'p1'
            ? 'p2'
            : 'p1'
          : settings.feedTarget;
      this.lastFeedTarget = target;
      this.state = feedBall(this.state, target, params).state;
      this.noBallFrames = 0;
    }

    const commands = { p1: inputs.p1.read(), p2: inputs.p2.read() };
    const result = stepRally(this.state, commands, params);
    this.state = result.state;
    this.noBallFrames = this.state.ball ? 0 : this.noBallFrames + 1;
    for (const event of result.events) this.showRallyEvent(event);
  }

  protected override afterDraw(): void {
    this.sceneData.onFrame?.(this.state);
  }
}
