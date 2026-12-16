// 球員的指令，見 docs/spec/architecture.md 的架構原則 3、5
//
// 遊戲只認得指令，不管指令來自鍵盤、觸控、AI 還是網路。

import type { ShotType } from './hit';
import { vec2, type Vec2 } from './vector';

export type PlayerCommand = Readonly<{
  /**
   * 移動方向（遊戲座標）：x 往右、y 往遠端（畫面上方），長度最多 1。
   * 揮拍的瞬間，這個方向也是瞄準方向：左右決定落點左右，往對手的方向是深、反方向是淺
   */
  move: Vec2;
  /** 這一幀按下擊球鍵時是擊球種類，沒有按是 null */
  shot: ShotType | null;
}>;

export const IDLE_COMMAND: PlayerCommand = { move: vec2(0, 0), shot: null };
