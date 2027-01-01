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
import { t, type PlayerNames } from '../../i18n';
import type { InputSource } from '../../input/InputSource';
import type { MatchCommand, MatchStatus, MatchStore } from '../../store/match';
import { FONT_FAMILY, GAME_WIDTH } from '../constants';
import { phaseLabel } from '../labels';
import { groundToScreen } from '../projection';
import { CourtScene } from './CourtScene';

export type MatchSceneData = Readonly<{
  inputs: Readonly<Record<PlayerId, InputSource>>;
  params: GameParams;
  /** React 和 Phaser 之間的比賽狀態和指令（架構原則 9） */
  store: MatchStore;
  /** 每場比賽的亂數 seed；同樣的 seed 和輸入會打出同樣的比賽 */
  createSeed: () => number;
  /** 畫面上的球員名稱 */
  names: PlayerNames;
  /** 每一幀推進 core 之後呼叫，例如暫時的發球輸入要讀比賽狀態 */
  onTick?: (state: MatchState) => void;
  /** 每次畫面更新後呼叫，例如開發模式的面板顯示 core 的狀態 */
  onFrame?: (state: MatchState) => void;
}>;

/**
 * 比賽畫面：發球、規則判定、計分、換發球、換場都由 core 的 stepMatch 決定，
 * 這裡只把狀態畫出來，並在上方顯示目前的比賽階段。
 *
 * React 透過 store 送來「開始、暫停、繼續、離開」，比賽狀態和得分事件也寫回 store；
 * 只在改變時寫入，React 不會每一幀重新渲染。
 */
export class MatchScene extends CourtScene {
  private sceneData!: MatchSceneData;
  private match: MatchState = createMatch();
  private status: MatchStatus = 'idle';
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
    this.match = createMatch();
    this.status = 'idle';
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

  protected override isRunning(): boolean {
    return this.status === 'playing' || this.status === 'over';
  }

  protected override beforeTick(): void {
    for (const command of this.sceneData.store.getState().takeCommands()) this.apply(command);
    if (!this.isRunning()) {
      // 暫停中按的鍵直接丟掉，繼續時才不會馬上揮拍
      this.sceneData.inputs.p1.read();
      this.sceneData.inputs.p2.read();
    }
  }

  /** 處理 React 送來的指令 */
  private apply(command: MatchCommand): void {
    switch (command.type) {
      case 'start':
        this.match = createMatch({ ...DEFAULT_MATCH_CONFIG, seed: this.sceneData.createSeed() });
        this.resetView(this.sceneData.params);
        this.status = 'playing';
        break;
      case 'pause':
        if (this.status === 'playing') this.status = 'paused';
        break;
      case 'resume':
        if (this.status === 'paused') this.status = 'playing';
        break;
      case 'leave':
        this.match = createMatch();
        this.resetView(this.sceneData.params);
        this.status = 'idle';
        break;
    }
    this.syncStore();
  }

  protected tick(): void {
    const { inputs, params } = this.sceneData;
    const commands = { p1: inputs.p1.read(), p2: inputs.p2.read() };
    const result = stepMatch(this.match, commands, params);
    this.match = result.state;
    for (const event of result.events) this.showMatchEvent(event);
    if (this.match.phase.type === 'matchOver') this.status = 'over';
    this.syncStore();
    this.sceneData.onTick?.(this.match);
  }

  /** 把比賽狀態寫進 store；store 只在值真的改變時通知 React */
  private syncStore(): void {
    const idle = this.status === 'idle';
    this.sceneData.store.getState().sync({
      status: this.status,
      phase: idle ? null : this.match.phase.type,
      score: idle ? null : this.match.score,
    });
  }

  private showMatchEvent(event: MatchEvent): void {
    const { store } = this.sceneData;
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
      case 'pointWon':
        store.getState().notify({ type: 'pointWon', winner: event.winner, reason: event.reason });
        break;
      case 'matchOver':
        store.getState().notify({ type: 'matchOver', winner: event.winner });
        break;
      default:
        break;
    }
  }

  protected override afterDraw(): void {
    const text =
      this.status === 'idle'
        ? ''
        : phaseLabel(this.match.phase, this.match.score, this.sceneData.names);
    if (this.banner.text !== text) this.banner.setText(text);
    this.sceneData.onFrame?.(this.match);
  }
}
