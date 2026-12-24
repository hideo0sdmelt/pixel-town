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
  /** 選べない項目を決定したときの説明（カーソルを動かすと消える） */
  note: string;
}

export let title: Title | null = null;

export function openTitle() {
  const canContinue = hasSave();
  title = { cursor: canContinue ? 1 : 0, canContinue, note: '' };
}

/**
 * 上下で選ぶ。動いたら true。
 * 選べない項目にもカーソルは止まる（十字キーが効いていることが分かるように）
 */
export function titleMove(delta: number): boolean {
  if (!title) return false;
  const next = Math.max(0, Math.min(TITLE_ITEMS.length - 1, title.cursor + delta));
  if (next === title.cursor) return false;
  title.cursor = next;
  title.note = '';
  return true;
}

/** A ボタン：選んでいるもので始める。選べない項目なら説明を出して false */
export function titleActivate(): boolean {
  if (!title) return false;
  if (TITLE_ITEMS[title.cursor] === 'continue') {
    if (!title.canContinue || !loadGame()) {
      title.note = 'セーブがありません';
      return false;
    }
  } else {
    newGame();
  }
  title = null;
  return true;
}

/** 項目を直接押したとき。始まったら true */
export function titleSelect(i: number): boolean {
  if (!title) return false;
  title.cursor = i;
  return titleActivate();
}
