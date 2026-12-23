/*
 * タイトル画面の状態。表示は ui/titleView.ts が受け持つ。
 */
import { hasSave, loadGame, newGame } from './save';

export type TitleItem = 'new' | 'continue';
export const TITLE_ITEMS: TitleItem[] = ['new', 'continue'];

export interface Title {
  cursor: number;
  /** セーブがあるか（なければ「つづきから」は選べない） */
  canContinue: boolean;
}

export let title: Title | null = null;

export function openTitle() {
  const canContinue = hasSave();
  title = { cursor: canContinue ? 1 : 0, canContinue };
}

/** 上下で選ぶ。動いたら true */
export function titleMove(delta: number): boolean {
  if (!title || !title.canContinue) return false;
  const next = Math.max(0, Math.min(TITLE_ITEMS.length - 1, title.cursor + delta));
  if (next === title.cursor) return false;
  title.cursor = next;
  return true;
}

/** A ボタン：選んでいるもので始める */
export function titleActivate() {
  if (!title) return;
  if (TITLE_ITEMS[title.cursor] === 'continue' && loadGame()) {
    title = null;
    return;
  }
  newGame();
  title = null;
}

/** 項目を直接押したとき */
export function titleSelect(i: number) {
  if (!title) return;
  if (TITLE_ITEMS[i] === 'continue' && !title.canContinue) return;
  title.cursor = i;
  titleActivate();
}
