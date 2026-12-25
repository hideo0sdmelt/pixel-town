/*
 * タイトル画面の状態。表示は ui/titleView.ts が受け持つ。
 */
import { openSettingsOnly } from './menu';
import type { SceneId } from '../data/types';
import { hasSave, loadGame, newGame, savedScene } from './save';

export type TitleItem = 'new' | 'continue' | 'settings' | 'start' | 'cancel';
const TITLE_ITEMS: TitleItem[] = ['new', 'continue', 'settings'];
/** セーブがあるのに「はじめから」を選んだとき、確かめる項目 */
const CONFIRM_ITEMS: TitleItem[] = ['start', 'cancel'];

/** 今出している項目 */
export const titleItems = (t: Title) => (t.confirm ? CONFIRM_ITEMS : TITLE_ITEMS);

/** 決定した結果：始まった・選べなかった・設定を開いた・確かめている・確かめるのをやめた */
export type TitleResult = 'started' | 'refused' | 'settings' | 'asked' | 'back';

export interface Title {
  cursor: number;
  /** セーブがあるか（なければ「つづきから」は選べない） */
  canContinue: boolean;
  /** セーブした場面（「つづきから」の横に出す） */
  savedAt: SceneId | null;
  /** 「はじめから」で前の記録を消してよいか、確かめているところか */
  confirm: boolean;
  /** 選べない項目を決定したときの説明（カーソルを動かすと消える）か、確かめる文 */
  note: string;
}

export let title: Title | null = null;

export function openTitle() {
  const canContinue = hasSave();
  title = { cursor: canContinue ? 1 : 0, canContinue, savedAt: canContinue ? savedScene() : null, confirm: false, note: '' };
}

/**
 * 上下で選ぶ。動いたら true。
 * 選べない項目にもカーソルは止まる（十字キーが効いていることが分かるように）
 */
export function titleMove(delta: number): boolean {
  if (!title) return false;
  const next = Math.max(0, Math.min(titleItems(title).length - 1, title.cursor + delta));
  if (next === title.cursor) return false;
  title.cursor = next;
  if (!title.confirm) title.note = '';
  return true;
}

/** 確かめるのをやめて、元の項目に戻る。確かめていなければ false */
export function titleBack(): boolean {
  if (!title?.confirm) return false;
  title.confirm = false;
  title.cursor = TITLE_ITEMS.indexOf('new');
  title.note = '';
  return true;
}

/** A ボタン：選んでいるものを実行する。設定はタイトルの上に重ねて開く */
export function titleActivate(): TitleResult {
  if (!title) return 'refused';
  const item = titleItems(title)[title.cursor];
  if (item === 'cancel') {
    titleBack();
    return 'back';
  }
  if (item === 'new' && title.canContinue) {
    title.confirm = true;
    title.cursor = CONFIRM_ITEMS.indexOf('cancel');
    title.note = '前の記録は消えます。はじめますか？';
    return 'asked';
  }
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
