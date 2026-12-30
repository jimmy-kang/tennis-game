import { Scene, type GameObjects } from 'phaser';
import {
  PLAYER_IDS,
  advanceFixedStep,
  swingProgress,
  type GameParams,
  type PlayerId,
  type RallyEvent,
  type RallyState,
  type Vec2,
} from '@tennis/core';
import { t } from '../../i18n';
import { COLORS } from '../colors';
import { FONT_FAMILY } from '../constants';
import { timingLabel } from '../labels';
import { groundToScreen } from '../projection';
import { drawBall, drawBounceMark, drawCourt, drawPlayer } from '../render';

/** 落點標記顯示多久（幀） */
const BOUNCE_MARK_FRAMES = 90;

type BounceMark = Readonly<{ position: Vec2; frame: number }>;

/**
 * 比賽和練習共用的畫面：用固定時間步長推進 core 的狀態，再把球場、球員和球畫出來。
 * 畫面不做任何規則判斷（架構原則 7）；子類別只決定每一幀怎麼推進 core。
 */
export abstract class CourtScene extends Scene {
  protected params!: GameParams;
  private accumulatorMs = 0;
  private bounceMarks: BounceMark[] = [];
  private dynamic!: GameObjects.Graphics;

  /** 現在要畫的對打狀態 */
  protected abstract get rally(): RallyState;

  /** 前進一幀 */
  protected abstract tick(): void;

  /** 每次畫面更新、推進 core 之前呼叫，例如處理 React 送來的指令 */
  protected beforeTick(): void {}

  /** 每次畫面更新、畫完之後呼叫 */
  protected afterDraw(): void {}

  /** 是否推進 core；暫停或還沒開始時是 false，畫面停在原地 */
  protected isRunning(): boolean {
    return true;
  }

  protected resetView(params: GameParams): void {
    this.params = params;
    this.accumulatorMs = 0;
    this.bounceMarks = [];
  }

  create(): void {
    drawCourt(this.add.graphics());
    this.dynamic = this.add.graphics();
  }

  override update(_time: number, delta: number): void {
    this.beforeTick();
    if (!this.isRunning()) {
      // 暫停時不累積時間，繼續時才不會一次補跑好幾幀
      this.accumulatorMs = 0;
      this.draw();
      this.afterDraw();
      return;
    }
    const step = advanceFixedStep(this.accumulatorMs, delta);
    this.accumulatorMs = step.accumulatorMs;
    for (let i = 0; i < step.steps; i += 1) {
      this.tick();
      const frame = this.rally.frame;
      this.bounceMarks = this.bounceMarks.filter((m) => frame - m.frame < BOUNCE_MARK_FRAMES);
    }
    this.draw();
    this.afterDraw();
  }

  /** 擊球時機、揮空、擦網的提示和落點標記 */
  protected showRallyEvent(event: RallyEvent): void {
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
        this.bounceMarks.push({ position: event.position, frame: this.rally.frame });
        break;
      default:
        break;
    }
  }

  /** 在球員上方顯示一段往上飄、慢慢消失的文字 */
  protected popup(playerId: PlayerId, text: string, highlight: boolean): void {
    const pos = this.rally.players[playerId].pos;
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
    const rally = this.rally;
    g.clear();
    for (const mark of this.bounceMarks) {
      drawBounceMark(
        g,
        mark.position.x,
        mark.position.y,
        (rally.frame - mark.frame) / BOUNCE_MARK_FRAMES,
      );
    }
    // 遠端的球員先畫，近端的球員疊在上面；換場後玩家 1 在遠端
    const depth = (id: PlayerId) => (rally.players[id].side === 'far' ? 0 : 1);
    const ids = [...PLAYER_IDS].sort((a, b) => depth(a) - depth(b));
    for (const id of ids) {
      const player = rally.players[id];
      drawPlayer(
        g,
        player,
        COLORS[id],
        swingProgress(player, rally.frame, this.params),
        this.params.swing.reach,
      );
    }
    if (rally.ball) drawBall(g, rally.ball.pos);
  }
}
