import { useStore } from 'zustand';
import { matchStore, type MatchStore, type MatchStoreState } from './match';

/**
 * React 讀取比賽 store。用 selector 只選需要的欄位：
 * 選到的值沒變時元件不會重新渲染（例如只選 status，比分改變時不會渲染）。
 */
export const useMatchStore = <T>(
  selector: (state: MatchStoreState) => T,
  store: MatchStore = matchStore,
): T => useStore(store, selector);
