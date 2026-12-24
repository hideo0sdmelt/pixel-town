/*
 * タイトル画面の状態。表示は ui/titleView.ts が受け持つ。
 */
import { openSettingsOnly } from './menu';
import type { SceneId } from '../data/types';
import { hasSave, loadGame, newGame, savedScene } from './save';

export type TitleItem = 'new' | 'continue' | 'settings';
export const TITLE_ITEMS: TitleItem[] = ['new', 'continue', 'settings'];

/** 決定した結果：始まった・選べなかった・設定を開いた */
export type TitleResult = 'started' | 'refused' | 'settings';

export interface Title {
  cursor: number;
  /** セーブがあるか（なければ「つづきから」は選べない） */
  canContinue: boolean;
  /** セーブした場面（「つづきから」の横に出す） */
  savedAt: SceneId | null;
  /** 選べない項目を決定したときの説明（カーソルを動かすと消える） */
  note: string;
}

export let title: Title | null = null;

export function openTitle() {
  const canContinue = hasSave();
  title = { cursor: canContinue ? 1 : 0, canContinue, savedAt: canContinue ? savedScene() : null, note: '' };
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

/** A ボタン：選んでいるものを実行する。設定はタイトルの上に重ねて開く */
export function titleActivate(): TitleResult {
  if (!title) return 'refused';
  const item = TITLE_ITEMS[title.cursor];
  if (item === 'settings') {
    title.note = '';
    openSettingsOnly();
    return 'settings';
  }
  if (item === 'continue') {
    if (!title.canContinue || !loadGame()) {
      title.note = 'セーブがありません';
      return 'refused';
    }
  } else {
    newGame();
  }
  title = null;
  return 'started';
}

/** 項目を直接押したとき */
export function titleSelect(i: number): TitleResult {
  if (!title) return 'refused';
  title.cursor = i;
  return titleActivate();
}
