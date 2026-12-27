/*
 * メニューの状態（どのページの、どの項目を選んでいるか）。表示は ui/menuView.ts が受け持つ。
 *
 *   いちばん上：もちもの・セーブ・せってい・そうさ・タイトルへ・とじる
 *   せってい  ：メッセージ・BGM・効果音・音量・ミニマップ・いつもダッシュ・もどる
 *   もちもの  ：持っている物・もどる
 *   そうさ    ：操作の一覧（index.html の #menuHelp）・もどる
 *   タイトルへ：セーブしてもどる・そのままもどる・やめる
 *   かくにん  ：はい・いいえ（前のセーブに上書きするときだけ、1 回確かめる）
 *
 * セーブは 1 つしか持てず、上書きすると前の地点には戻れなくなるので、上書きのときだけ確かめる。
 * ふつうは上書きしたくて押すので、カーソルは「はい」から始める。
 * 「そのままもどる」は中断データを書くだけで、セーブには触れないので確かめない
 */
import { ITEMS } from '../data/items';
import { SCENE_NAMES } from '../data/sceneNames';
import type { ItemId, SfxId } from '../data/types';
import { openDialog } from './dialog';
import type { Dir } from './dir';
import { progress } from './progress';
import { formatAt, hasSave, saveGame, slotInfo, suspendGame } from './save';
import { settings, TEXT_SPEEDS, updateSettings } from './settings';
import { openTitle } from './title';

export type MenuPage = 'top' | 'settings' | 'items' | 'help' | 'toTitle' | 'confirm';

/** 確かめてから行うこと */
export type Pending = 'save' | 'saveAndTitle';

export type MenuRow =
  | { kind: 'page'; page: Exclude<MenuPage, 'top'>; label: string }
  | { kind: 'save'; label: string }
  | { kind: 'confirm'; yes: boolean; label: string }
  | { kind: 'close'; label: string }
  | { kind: 'back'; label: string }
  | { kind: 'setting'; key: 'text' | 'bgm' | 'se' | 'volume' | 'minimap' | 'autoDash'; label: string }
  | { kind: 'item'; item: ItemId; label: string }
  | { kind: 'toTitle'; save: boolean; label: string };

/** 確かめているもの：何をするか、「いいえ」で戻るページと項目 */
export interface Confirm {
  pending: Pending;
  page: MenuPage;
  cursor: number;
}

export interface Menu {
  page: MenuPage;
  cursor: number;
  /** タイトル画面から設定だけを開いたとき。もどると閉じてタイトルに戻る */
  settingsOnly?: boolean;
  /** page が 'confirm' のとき、何を確かめているか */
  confirm?: Confirm;
}

export let menu: Menu | null = null;

const TOP: MenuRow[] = [
  { kind: 'page', page: 'items', label: 'もちもの' },
  { kind: 'save', label: 'セーブ' },
  { kind: 'page', page: 'settings', label: 'せってい' },
  { kind: 'page', page: 'help', label: 'そうさ' },
  { kind: 'page', page: 'toTitle', label: 'タイトルへ' },
  { kind: 'close', label: 'とじる' },
];

/** タイトルへ戻るとき。ほとんどはセーブしたいはずなので、セーブしてもどるを先に置く */
const TO_TITLE: MenuRow[] = [
  { kind: 'toTitle', save: true, label: 'セーブしてもどる' },
  { kind: 'toTitle', save: false, label: 'そのままもどる' },
  { kind: 'back', label: 'やめる' },
];

const HELP: MenuRow[] = [{ kind: 'back', label: 'もどる' }];

const CONFIRM: MenuRow[] = [
  { kind: 'confirm', yes: true, label: 'はい' },
  { kind: 'confirm', yes: false, label: 'いいえ' },
];

/** タイトルへ戻るページの下に出す注意 */
export const TO_TITLE_NOTE = 'そのままもどっても、次は「中断したところから」続けられます（セーブは前のまま）。';

const SETTINGS: MenuRow[] = [
  { kind: 'setting', key: 'text', label: 'メッセージ' },
  { kind: 'setting', key: 'bgm', label: 'BGM' },
  { kind: 'setting', key: 'se', label: '効果音' },
  { kind: 'setting', key: 'volume', label: '音量' },
  { kind: 'setting', key: 'minimap', label: 'ミニマップ' },
  { kind: 'setting', key: 'autoDash', label: 'いつもダッシュ' },
  { kind: 'back', label: 'もどる' },
];

export const PAGE_TITLES: Record<MenuPage, string> = { top: 'メニュー', settings: 'せってい', items: 'もちもの', help: 'そうさ', toTitle: 'タイトルへ', confirm: 'かくにん' };

/** 上書きを確かめる文。前のセーブの場所と日時を出す。長い場所名のときは日時の前で折り返すよう、日時の中と後ろは折り返さない空白にする */
export function confirmText(p: Pending): string {
  const prev = slotInfo('save');
  const at = prev?.at ? `${formatAt(prev.at).replace(' ', '\u00a0')}\u00a0` : '';
  const where = [prev?.scene ? SCENE_NAMES[prev.scene] : '', at].filter(Boolean).join(' ') || '前の記録';
  return `${where}に上書きします。\n${p === 'save' ? 'よろしいですか？' : 'セーブして、タイトルへもどりますか？'}`;
}

/** タイトルへ戻ったときに呼ぶ（曲をタイトルの曲に替えるなど。main.ts が渡す） */
let backToTitleHook: () => void = () => {};
export function onBackToTitle(f: () => void) {
  backToTitleHook = f;
}

/** そのページの項目 */
export function menuRows(page: MenuPage): MenuRow[] {
  if (page === 'top') return TOP;
  if (page === 'settings') return SETTINGS;
  if (page === 'help') return HELP;
  if (page === 'toTitle') return TO_TITLE;
  if (page === 'confirm') return CONFIRM;
  return [...progress.items.map((item): MenuRow => ({ kind: 'item', item, label: ITEMS[item].name })), { kind: 'back', label: 'もどる' }];
}

export function openMenu() {
  menu = { page: 'top', cursor: 0 };
}

/** タイトル画面から、設定のページだけを開く */
export function openSettingsOnly() {
  menu = { page: 'settings', cursor: 0, settingsOnly: true };
}

export function closeMenu() {
  menu = null;
}

/** B・X・Esc：下のページならいちばん上へ戻り、いちばん上なら閉じる */
export function menuBack() {
  if (!menu) return;
  if (menu.page === 'top' || menu.settingsOnly) closeMenu();
  else if (menu.confirm) menu = { page: menu.confirm.page, cursor: menu.confirm.cursor };
  else menu = { page: 'top', cursor: TOP.findIndex((r) => r.kind === 'page' && r.page === menu!.page) };
}

/** 上下で項目を選び、左右で値を変える。何か変わったら true（カーソルの音を鳴らすため） */
export function menuMove(d: Dir): boolean {
  if (!menu) return false;
  const rows = menuRows(menu.page);
  const n = rows.length;
  if (d === 'up' || d === 'down') {
    menu.cursor = (menu.cursor + (d === 'up' ? n - 1 : 1)) % n;
    return true;
  }
  const row = rows[menu.cursor];
  if (row.kind !== 'setting') return false;
  changeSetting(row.key, d === 'right' ? 1 : -1, false);
  return true;
}

/** A ボタン：選んでいる項目を実行する。鳴らす効果音を返す */
export function menuActivate(): SfxId | null {
  if (!menu) return null;
  const row = menuRows(menu.page)[menu.cursor];
  switch (row.kind) {
    case 'page':
      menu = { page: row.page, cursor: 0 };
      return 'ok';
    case 'save':
      // 前のセーブがあるときだけ、上書きしてよいか確かめる
      if (hasSave()) {
        ask('save');
        return 'ok';
      }
      return run('save');
    case 'confirm':
      if (!row.yes) {
        menuBack();
        return 'cancel';
      }
      return run(menu.confirm!.pending);
    case 'close':
      closeMenu();
      return 'cancel';
    case 'back':
      menuBack();
      return 'cancel';
    case 'setting':
      changeSetting(row.key, 1, true);
      return 'ok';
    case 'item':
      return null;
    case 'toTitle':
      if (!row.save) return backToTitle();
      if (hasSave()) {
        ask('saveAndTitle');
        return 'ok';
      }
      return run('saveAndTitle');
  }
}

/** 上書きを確かめるページを開く。カーソルは「はい」から */
function ask(pending: Pending) {
  if (!menu) return;
  menu = { page: 'confirm', cursor: CONFIRM.findIndex((r) => r.kind === 'confirm' && r.yes), confirm: { pending, page: menu.page, cursor: menu.cursor } };
}

/** そのままタイトルへ戻る。中断データを書くので、次は中断したところから続けられる（セーブには触れない） */
function backToTitle(): SfxId {
  closeMenu();
  suspendGame();
  openTitle();
  backToTitleHook();
  return 'ok';
}

/** 確かめたことを行う。鳴らす効果音を返す */
function run(pending: Pending): SfxId {
  closeMenu();
  if (!saveGame()) {
    const why = 'ブラウザの設定で、保存が止められているかもしれません。';
    openDialog('', pending === 'save' ? ['記録できませんでした。', why] : ['記録できなかったので、タイトルへはもどりません。', why]);
    return 'cancel';
  }
  if (pending === 'save') {
    openDialog('', ['ここまでの冒険を記録しました。']);
    return 'save';
  }
  openTitle();
  backToTitleHook();
  return 'save';
}

/** 項目を直接押したとき */
export function menuSelect(i: number): SfxId | null {
  if (!menu) return null;
  menu.cursor = i;
  return menuActivate();
}

/**
 * 設定を 1 段変える。オン・オフは切り替え、音量は増減、メッセージの速さは段を進める
 * wrap なら最後の次は最初に戻る（A ボタンで順に回すとき）
 */
export function changeSetting(key: Extract<MenuRow, { kind: 'setting' }>['key'], delta: number, wrap: boolean) {
  if (key === 'bgm' || key === 'se' || key === 'minimap' || key === 'autoDash') updateSettings({ [key]: !settings[key] });
  else if (key === 'volume') updateSettings({ volume: settings.volume + delta });
  else {
    const n = TEXT_SPEEDS.length;
    const i = TEXT_SPEEDS.indexOf(settings.textSpeed) + delta;
    updateSettings({ textSpeed: TEXT_SPEEDS[wrap ? (i + n) % n : Math.max(0, Math.min(n - 1, i))] });
  }
}
