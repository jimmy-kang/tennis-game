import type { GameObjects } from 'phaser';
import {
  DEFAULT_MATCH_CONFIG,
  createMatch,
  stepMatch,
  type GameParams,
  type MatchEvent,
  type MatchState,
  type PlayerId,
  type RallyState,
} from '@tennis/core';
import { t } from '../../i18n';
import type { InputSource } from '../../input/InputSource';
import { FONT_FAMILY, GAME_WIDTH } from '../constants';
import { phaseLabel } from '../labels';
import { groundToScreen } from '../projection';
import { CourtScene } from './CourtScene';

export type MatchSceneData = Readonly<{
  inputs: Readonly<Record<PlayerId, InputSource>>;
  params: GameParams;
  /** 亂數的 seed；同樣的 seed 和輸入會打出同樣的比賽 */
  seed: number;
  /** 每一幀推進 core 之後呼叫，例如暫時的發球輸入要讀比賽狀態 */
  onTick?: (state: MatchState) => void;
  /** 每次畫面更新後呼叫，例如開發模式的面板顯示 core 的狀態 */
  onFrame?: (state: MatchState) => void;
}>;

/**
 * 比賽畫面：發球、規則判定、計分、換發球、換場都由 core 的 stepMatch 決定，
 * 這裡只把狀態畫出來，並在上方顯示目前的比賽階段。
 */
export class MatchScene extends CourtScene {
  private sceneData!: MatchSceneData;
  private match: MatchState = createMatch();
  private banner!: GameObjects.Text;

  constructor() {
    super('MatchScene');
  }

  protected get rally(): RallyState {
    return this.match.rally;
  }

  init(data: MatchSceneData): void {
    this.sceneData = data;
    this.resetView(data.params);
    this.match = createMatch({ ...DEFAULT_MATCH_CONFIG, seed: data.seed });
  }

  override create(): void {
    super.create();
    // 放在球網上方：只在發球準備和死球時顯示，不會擋住對打中的球
    const net = groundToScreen(0, 0);
    this.banner = this.add
      .text(GAME_WIDTH / 2, net.y - 45, '', {
        fontFamily: FONT_FAMILY,
        fontSize: '30px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 5,
      })
      .setOrigin(0.5)
      .setDepth(10);
  }

  protected tick(): void {
    const { inputs, params } = this.sceneData;
    const commands = { p1: inputs.p1.read(), p2: inputs.p2.read() };
    const result = stepMatch(this.match, commands, params);
    this.match = result.state;
    for (const event of result.events) this.showMatchEvent(event);
    this.sceneData.onTick?.(this.match);
  }

  private showMatchEvent(event: MatchEvent): void {
    switch (event.type) {
      case 'net':
        if (event.contact === 'cord') {
          const hitter = this.match.rally.lastHitter;
          if (hitter && hitter !== 'feeder') this.popup(hitter, t.match.netCord, false);
        }
        break;
      case 'hit':
      case 'whiff':
      case 'bounce':
        this.showRallyEvent(event);
        break;
      default:
        break;
    }
  }

  protected override afterDraw(): void {
    const text = phaseLabel(this.match.phase, this.match.score);
    if (this.banner.text !== text) this.banner.setText(text);
    this.sceneData.onFrame?.(this.match);
  }
}
