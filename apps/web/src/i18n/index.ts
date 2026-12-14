import { zhTW } from './zh-TW';

export type Messages = typeof zhTW;

// 目前只有繁體中文；之後加英文時換成 i18n 套件
export const t: Messages = zhTW;
