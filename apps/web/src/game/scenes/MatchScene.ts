import { Scene, type GameObjects } from 'phaser';
import { vec3 } from '@tennis/core';
import { drawBall, drawCourt } from '../render';

export class MatchScene extends Scene {
  private dynamic!: GameObjects.Graphics;

  constructor() {
    super('MatchScene');
  }

  create(): void {
    drawCourt(this.add.graphics());
    this.dynamic = this.add.graphics();
    // 測試用：把球放在遠端發球區上方 1.2m
    drawBall(this.dynamic, vec3(1.5, 4, 1.2));
  }
}
