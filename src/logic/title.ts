/*
 * タイトル画面の状態。表示は ui/titleView.ts が受け持つ。
 *
 *   いちばん上：はじめから・つづきから・せってい
 *   はじめからの確認：はじめる・やめる（中断データがあるときだけ。中断した続きは消える。セーブは残る）
 *   つづきからの選択：中断したところから・セーブから・やめる（両方あるときだけ。片方ならそのまま始める）
 */
import { openSettingsOnly } from './menu';
import { hasSuspend, loadGame, newGame, slotInfo, storageWorks, type SlotInfo } from './save';

export type TitleItem = 'new' | 'continue' | 'settings' | 'start' | 'cancel' | 'resume' | 'load';
export type TitleMode = 'top' | 'confirmNew' | 'pick';

const ITEMS: Record<TitleMode, TitleItem[]> = {
  top: ['new', 'continue', 'settings'],
  confirmNew: ['start', 'cancel'],
  pick: ['resume', 'load', 'cancel'],
};

/** 今出している項目 */
export const titleItems = (t: Title) => ITEMS[t.mode];

/** 決定した結果：始まった・選べなかった・設定を開いた・確かめている（選んでいる）・やめて戻った */
export type TitleResult = 'started' | 'refused' | 'settings' | 'asked' | 'back';

export interface Title {
  cursor: number;
  mode: TitleMode;
  /** セーブか中断データがあるか（なければ「つづきから」は選べない） */
  canContinue: boolean;
  /** セーブの場面と日時 */
  save: SlotInfo | null;
  /** 中断データの場面と日時 */
  suspend: SlotInfo | null;
  /** 選べない項目を決定したときの説明（カーソルを動かすと消える）か、確かめる文 */
  note: string;
  /** 記録できない環境のときの知らせ（note がないときに出す） */
  warn: string;
}

export let title: Title | null = null;

/** 新しいほう（日時が分からなければ、中断データを新しいとみなす） */
const suspendIsNewer = (t: Title) => !t.save || !t.suspend || (t.suspend.at ?? Infinity) >= (t.save.at ?? 0);

/** 新しいほうの記録（「つづきから」の横に出す）。どちらもなければ null */
export const newestSlot = (t: Title): SlotInfo | null => (suspendIsNewer(t) ? (t.suspend ?? t.save) : t.save);

export function openTitle() {
  const save = slotInfo('save');
  const suspend = slotInfo('suspend');
  const canContinue = !!(save || suspend);
  title = {
    cursor: canContinue ? 1 : 0,
    mode: 'top',
    canContinue,
    save,
    suspend,
    note: '',
    warn: storageWorks() ? '' : 'この環境では記録できません（セーブできません）',
  };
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
  if (title.mode === 'top') title.note = '';
  return true;
}

/** 確かめる・選ぶのをやめて、元の項目に戻る。いちばん上なら false */
export function titleBack(): boolean {
  if (!title || title.mode === 'top') return false;
  const from = title.mode;
  title.mode = 'top';
  title.cursor = ITEMS.top.indexOf(from === 'pick' ? 'continue' : 'new');
  title.note = '';
  return true;
}

/** A ボタン：選んでいるものを実行する。設定はタイトルの上に重ねて開く */
export function titleActivate(): TitleResult {
  if (!title) return 'refused';
  const t = title;
  const item = titleItems(t)[t.cursor];
  switch (item) {
    case 'cancel':
      titleBack();
      return 'back';
    case 'settings':
      t.note = '';
      openSettingsOnly();
      return 'settings';
    case 'new':
      // 中断した続きがあるときだけ、消えてよいか確かめる（セーブは残る）
      if (hasSuspend()) {
        t.mode = 'confirmNew';
        t.cursor = ITEMS.confirmNew.indexOf('cancel');
        t.note = '中断した続きは消えます。はじめますか？';
        return 'asked';
      }
      newGame();
      break;
    case 'start':
      newGame();
      break;
    case 'continue':
      if (!t.canContinue) {
        t.note = 'セーブがありません';
        return 'refused';
      }
      // 両方あれば、どちらから続けるか選ぶ（新しいほうにカーソルを置く）
      if (t.save && t.suspend) {
        t.mode = 'pick';
        t.cursor = ITEMS.pick.indexOf(suspendIsNewer(t) ? 'resume' : 'load');
        t.note = '';
        return 'asked';
      }
      if (!loadGame(t.suspend ? 'suspend' : 'save')) return refuse(t);
      break;
    case 'resume':
      if (!loadGame('suspend')) return refuse(t);
      break;
    case 'load':
      if (!loadGame('save')) return refuse(t);
      break;
  }
  title = null;
  return 'started';
}

/** 記録が読めなかったとき（読んでいる間に消えた・壊れたなど） */
function refuse(t: Title): TitleResult {
  t.mode = 'top';
  t.cursor = ITEMS.top.indexOf('continue');
  t.note = '記録を読めませんでした';
  return 'refused';
}

/** 項目を直接押したとき */
export function titleSelect(i: number): TitleResult {
  if (!title) return 'refused';
  title.cursor = i;
  return titleActivate();
}
