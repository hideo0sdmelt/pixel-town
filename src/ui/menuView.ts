/*
 * メニュー画面（DOM）。メニューと設定の状態に合わせて表示を変えるだけ。
 */
import { changeValue, menuSelect, MENU_ITEMS, type Menu } from '../logic/menu';
import { TEXT_SPEED_LABELS, VOLUME_MAX, type Settings } from '../logic/settings';

const panel = document.getElementById('menuPanel')!;
const rows = MENU_ITEMS.map((item) => panel.querySelector<HTMLElement>(`[data-item="${item}"]`)!);
const bgmValue = document.getElementById('mBgm')!;
const mapValue = document.getElementById('mMap')!;
const textValue = document.getElementById('mText')!;
const volFill = document.getElementById('mVolFill')!;
const volBar = document.getElementById('mVolBar')!;

export function initMenuView() {
  rows.forEach((row, i) => {
    row.addEventListener('pointerdown', (e) => {
      if ((e.target as HTMLElement).closest('button')) return;
      e.preventDefault();
      menuSelect(i);
    });
  });
  document.getElementById('mVolDown')!.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    changeValue('volume', -1);
  });
  document.getElementById('mVolUp')!.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    changeValue('volume', 1);
  });
}

let last = '';

export function renderMenu(m: Menu | null, s: Settings) {
  const key = m ? `${m.cursor}:${s.bgm}:${s.volume}:${s.minimap}:${s.textSpeed}` : '';
  if (key === last) return;
  last = key;
  panel.hidden = !m;
  if (!m) return;
  rows.forEach((row, i) => row.classList.toggle('sel', i === m.cursor));
  bgmValue.textContent = s.bgm ? 'オン' : 'オフ';
  mapValue.textContent = s.minimap ? 'オン' : 'オフ';
  textValue.textContent = TEXT_SPEED_LABELS[s.textSpeed];
  volFill.style.width = `${(s.volume / VOLUME_MAX) * 100}%`;
  volBar.setAttribute('aria-valuenow', String(s.volume));
}
