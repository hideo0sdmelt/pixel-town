/*
 * メニューの状態（どのページの、どの項目を選んでいるか）。表示は ui/menuView.ts が受け持つ。
 *
 *   いちばん上：もちもの・セーブ・せってい・とじる
 *   せってい  ：メッセージ・BGM・効果音・音量・ミニマップ・いつもダッシュ・もどる
 *   もちもの  ：持っている物・もどる
 */
import { ITEMS } from '../data/items';
import type { ItemId, SfxId } from '../data/types';
import { openDialog } from './dialog';
import type { Dir } from './dir';
import { progress } from './progress';
import { saveGame } from './save';
import { settings, TEXT_SPEEDS, updateSettings } from './settings';

export type MenuPage = 'top' | 'settings' | 'items';

export type MenuRow =
  | { kind: 'page'; page: Exclude<MenuPage, 'top'>; label: string }
  | { kind: 'save'; label: string }
  | { kind: 'close'; label: string }
  | { kind: 'back'; label: string }
  | { kind: 'setting'; key: 'text' | 'bgm' | 'se' | 'volume' | 'minimap' | 'autoDash'; label: string }
  | { kind: 'item'; item: ItemId; label: string };

export interface Menu {
  page: MenuPage;
  cursor: number;
  /** タイトル画面から設定だけを開いたとき。もどると閉じてタイトルに戻る */
  settingsOnly?: boolean;
}

export let menu: Menu | null = null;

const TOP: MenuRow[] = [
  { kind: 'page', page: 'items', label: 'もちもの' },
  { kind: 'save', label: 'セーブ' },
  { kind: 'page', page: 'settings', label: 'せってい' },
  { kind: 'close', label: 'とじる' },
];

const SETTINGS: MenuRow[] = [
  { kind: 'setting', key: 'text', label: 'メッセージ' },
  { kind: 'setting', key: 'bgm', label: 'BGM' },
  { kind: 'setting', key: 'se', label: '効果音' },
  { kind: 'setting', key: 'volume', label: '音量' },
  { kind: 'setting', key: 'minimap', label: 'ミニマップ' },
  { kind: 'setting', key: 'autoDash', label: 'いつもダッシュ' },
  { kind: 'back', label: 'もどる' },
];

export const PAGE_TITLES: Record<MenuPage, string> = { top: 'メニュー', settings: 'せってい', items: 'もちもの' };

/** そのページの項目 */
export function menuRows(page: MenuPage): MenuRow[] {
  if (page === 'top') return TOP;
  if (page === 'settings') return SETTINGS;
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
    case 'save': {
      closeMenu();
      const ok = saveGame();
      openDialog('', ok ? ['ここまでの冒険を記録しました。'] : ['記録できませんでした。', 'ブラウザの設定で、保存が止められているかもしれません。']);
      return ok ? 'save' : 'cancel';
    }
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
  }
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
