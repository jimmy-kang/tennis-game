import { Scene, type GameObjects } from 'phaser';
import {
  PLAYER_IDS,
  advanceFixedStep,
  createRally,
  feedBall,
  stepRally,
  swingProgress,
  type GameParams,
  type PlayerId,
  type RallyEvent,
  type RallyState,
  type Vec2,
} from '@tennis/core';
import { t } from '../../i18n';
import type { InputSource } from '../../input/InputSource';
import { COLORS } from '../colors';
import { FONT_FAMILY } from '../constants';
import { timingLabel } from '../labels';
import { groundToScreen } from '../projection';
import { drawBall, drawBounceMark, drawCourt, drawPlayer } from '../render';

/** 開發和測試用的設定，可以在 Tweakpane 裡即時修改 */
export type MatchSettings = {
  /** 場上沒有球時，發球機自動送球 */
  autoFeed: boolean;
  /** 發球機送球給誰；alternate 是兩位玩家輪流 */
  feedTarget: PlayerId | 'alternate';
};

export type MatchSceneData = Readonly<{
  inputs: Readonly<Record<PlayerId, InputSource>>;
  params: GameParams;
  settings: MatchSettings;
  /** 這一幀有沒有按發球機的鍵 */
  consumeFeedRequest: () => boolean;
  /** 每次畫面更新後呼叫，例如開發模式的面板顯示 core 的狀態 */
  onFrame?: (state: RallyState) => void;
}>;

/** 球不見之後，等多久發球機自動送下一顆（幀） */
const AUTO_FEED_DELAY = 60;
/** 落點標記顯示多久（幀） */
const BOUNCE_MARK_FRAMES = 90;

type BounceMark = Readonly<{ position: Vec2; frame: number }>;

/**
 * 比賽畫面：用固定時間步長推進 core 的狀態，再把狀態畫出來。
 * 畫面不做任何規則判斷（架構原則 7），輸入只來自 InputSource（架構原則 3）。
 */
export class MatchScene extends Scene {
  private sceneData!: MatchSceneData;
  private state: RallyState = createRally();
  private accumulatorMs = 0;
  private noBallFrames = 0;
  private lastFeedTarget: PlayerId = 'p2';
  private bounceMarks: BounceMark[] = [];
  private dynamic!: GameObjects.Graphics;

  constructor() {
    super('MatchScene');
  }

  init(data: MatchSceneData): void {
    this.sceneData = data;
    this.state = createRally();
    this.accumulatorMs = 0;
    this.noBallFrames = AUTO_FEED_DELAY;
    this.lastFeedTarget = 'p2';
    this.bounceMarks = [];
  }

  create(): void {
    drawCourt(this.add.graphics());
    this.dynamic = this.add.graphics();
  }

  override update(_time: number, delta: number): void {
    const step = advanceFixedStep(this.accumulatorMs, delta);
    this.accumulatorMs = step.accumulatorMs;
    for (let i = 0; i < step.steps; i += 1) this.tick();
    this.draw();
    this.sceneData.onFrame?.(this.state);
  }

  /** 前進一幀 */
  private tick(): void {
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
    for (const event of result.events) this.onEvent(event);
    this.bounceMarks = this.bounceMarks.filter(
      (m) => this.state.frame - m.frame < BOUNCE_MARK_FRAMES,
    );
  }

  private onEvent(event: RallyEvent): void {
    switch (event.type) {
      case 'hit':
        this.popup(
          event.playerId,
          timingLabel(event.quality, event.hit.timing),
          event.quality === 'perfect',
        );
        break;
      case 'whiff':
        this.popup(event.playerId, t.timing.whiff, false);
        break;
      case 'bounce':
        this.bounceMarks.push({ position: event.position, frame: this.state.frame });
        break;
      default:
        break;
    }
  }

  /** 在球員上方顯示一段往上飄、慢慢消失的文字 */
  private popup(playerId: PlayerId, text: string, highlight: boolean): void {
    const pos = this.state.players[playerId].pos;
    const p = groundToScreen(pos.x, pos.y);
    const label = this.add
      .text(p.x, p.y - 30, text, {
        fontFamily: FONT_FAMILY,
        fontSize: highlight ? '28px' : '22px',
        fontStyle: 'bold',
        color: highlight ? '#ffe14d' : '#ffffff',
        stroke: '#000000',
        strokeThickness: 4,
      })
      .setOrigin(0.5);
    this.tweens.add({
      targets: label,
      y: p.y - 70,
      alpha: 0,
      duration: 800,
      onComplete: () => label.destroy(),
    });
  }

  private draw(): void {
    const g = this.dynamic;
    const { params } = this.sceneData;
    g.clear();
    for (const mark of this.bounceMarks) {
      drawBounceMark(
        g,
        mark.position.x,
        mark.position.y,
        (this.state.frame - mark.frame) / BOUNCE_MARK_FRAMES,
      );
    }
    // 遠端的球員先畫，近端的球員疊在上面
    for (const id of [...PLAYER_IDS].reverse()) {
      const player = this.state.players[id];
      drawPlayer(
        g,
        player,
        COLORS[id],
        swingProgress(player, this.state.frame, params),
        params.swing.reach,
      );
    }
    if (this.state.ball) drawBall(g, this.state.ball.pos);
  }
}
