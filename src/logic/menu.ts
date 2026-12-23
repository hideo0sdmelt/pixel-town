/*
 * メニューの状態（どの項目を選んでいるか）。表示は ui/menuView.ts が受け持つ。
 */
import type { Dir } from './dir';
import { settings, TEXT_SPEEDS, updateSettings } from './settings';

export type MenuItem = 'text' | 'bgm' | 'volume' | 'minimap' | 'close';
export const MENU_ITEMS: MenuItem[] = ['text', 'bgm', 'volume', 'minimap', 'close'];

export interface Menu {
  cursor: number;
}

export let menu: Menu | null = null;

export function openMenu() {
  menu = { cursor: 0 };
}

export function closeMenu() {
  menu = null;
}

/** 上下で項目を選び、左右で値を変える */
export function menuMove(d: Dir) {
  if (!menu) return;
  const n = MENU_ITEMS.length;
  if (d === 'up') menu.cursor = (menu.cursor + n - 1) % n;
  else if (d === 'down') menu.cursor = (menu.cursor + 1) % n;
  else changeValue(MENU_ITEMS[menu.cursor], d === 'right' ? 1 : -1);
}

/** A ボタン：選んでいる項目を実行する */
export function menuActivate() {
  if (!menu) return;
  const item = MENU_ITEMS[menu.cursor];
  if (item === 'bgm') updateSettings({ bgm: !settings.bgm });
  else if (item === 'minimap') updateSettings({ minimap: !settings.minimap });
  else if (item === 'text') changeTextSpeed(1, true);
  else if (item === 'close') closeMenu();
}

/** 項目を直接押したとき */
export function menuSelect(i: number) {
  if (!menu) return;
  menu.cursor = i;
  menuActivate();
}

export function changeValue(item: MenuItem, delta: number) {
  if (item === 'bgm') updateSettings({ bgm: !settings.bgm });
  else if (item === 'minimap') updateSettings({ minimap: !settings.minimap });
  else if (item === 'volume') updateSettings({ volume: settings.volume + delta });
  else if (item === 'text') changeTextSpeed(delta, false);
}

/** メッセージの速さを 1 段変える。wrap なら最後の次は最初に戻る（A ボタンで順に回すとき） */
function changeTextSpeed(delta: number, wrap: boolean) {
  const n = TEXT_SPEEDS.length;
  const i = TEXT_SPEEDS.indexOf(settings.textSpeed) + delta;
  updateSettings({ textSpeed: TEXT_SPEEDS[wrap ? (i + n) % n : Math.max(0, Math.min(n - 1, i))] });
}
