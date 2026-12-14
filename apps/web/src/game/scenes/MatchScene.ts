import { Scene } from 'phaser';
import { t } from '../../i18n';
import { FONT_FAMILY, GAME_HEIGHT, GAME_WIDTH } from '../constants';

export class MatchScene extends Scene {
  constructor() {
    super('MatchScene');
  }

  create(): void {
    this.add
      .text(GAME_WIDTH / 2, GAME_HEIGHT / 2, t.matchPlaceholder, {
        fontFamily: FONT_FAMILY,
        fontSize: '64px',
        color: '#f5f5f0',
      })
      .setOrigin(0.5);
  }
}
