import { Scene, type GameObjects } from 'phaser';
import {
  PLAYER_IDS,
  advanceFixedStep,
  createRally,
  stepRally,
  swingProgress,
  type GameParams,
  type PlayerId,
  type RallyState,
} from '@tennis/core';
import { COLORS } from '../colors';
import type { InputSource } from '../../input/InputSource';
import { drawCourt, drawPlayer } from '../render';

export type MatchSceneData = Readonly<{
  inputs: Readonly<Record<PlayerId, InputSource>>;
  params: GameParams;
}>;

/**
 * 比賽畫面：用固定時間步長推進 core 的狀態，再把狀態畫出來。
 * 畫面不做任何規則判斷（架構原則 7），輸入只來自 InputSource（架構原則 3）。
 */
export class MatchScene extends Scene {
  private inputs!: MatchSceneData['inputs'];
  private params!: GameParams;
  private state: RallyState = createRally();
  private accumulatorMs = 0;
  private dynamic!: GameObjects.Graphics;

  constructor() {
    super('MatchScene');
  }

  init(data: MatchSceneData): void {
    this.inputs = data.inputs;
    this.params = data.params;
    this.state = createRally();
    this.accumulatorMs = 0;
  }

  create(): void {
    drawCourt(this.add.graphics());
    this.dynamic = this.add.graphics();
  }

  override update(_time: number, delta: number): void {
    const step = advanceFixedStep(this.accumulatorMs, delta);
    this.accumulatorMs = step.accumulatorMs;
    for (let i = 0; i < step.steps; i += 1) {
      const commands = { p1: this.inputs.p1.read(), p2: this.inputs.p2.read() };
      this.state = stepRally(this.state, commands, this.params).state;
    }
    this.draw();
  }

  private draw(): void {
    const g = this.dynamic;
    g.clear();
    for (const id of PLAYER_IDS) {
      const player = this.state.players[id];
      const progress = swingProgress(player, this.state.frame, this.params);
      drawPlayer(g, player, COLORS[id], progress, this.params.swing.reach);
    }
  }
}
