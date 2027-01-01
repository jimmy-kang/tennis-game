import type { PlayerId } from '@tennis/core';
import type { PlayMode } from '../input/mode';
import { zhTW } from './zh-TW';

export type PlayerNames = Readonly<Record<PlayerId, string>>;

export type Messages = typeof zhTW;

// 目前只有繁體中文；之後加英文時換成 i18n 套件
export const t: Messages = zhTW;

/** 記分板和比賽文字裡的球員名稱：單人時玩家 2 是電腦 */
export const playerNames = (mode: PlayMode): PlayerNames => ({
  p1: zhTW.players.p1,
  p2: mode === 'solo' ? zhTW.players.computer : zhTW.players.p2,
});
