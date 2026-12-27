/*
 * メニュー画面（DOM）。メニューと設定・持ち物の状態に合わせて表示を変えるだけ。
 */
import { ITEMS } from '../data/items';
import type { SfxId } from '../data/types';
import { changeSetting, confirmText, menuRows, menuSelect, PAGE_TITLES, TO_TITLE_NOTE, type Menu, type MenuRow } from '../logic/menu';
import { progress } from '../logic/progress';
import { TEXT_SPEED_LABELS, VOLUME_MAX, type Settings } from '../logic/settings';

const panel = document.getElementById('menuPanel')!;
const titleEl = document.getElementById('menuTitle')!;
const list = document.getElementById('menuList')!;
const help = document.getElementById('menuHelp')!;
const note = document.getElementById('menuNote')!;

let sound: (id: SfxId) => void = () => {};

export function initMenuView(onSound: (id: SfxId) => void) {
  sound = onSound;
  list.addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement;
    const vol = t.closest<HTMLElement>('[data-vol]');
    if (vol) {
      e.preventDefault();
      changeSetting('volume', Number(vol.dataset.vol), false);
      sound('cursor');
      return;
    }
    const li = t.closest<HTMLElement>('li[data-i]');
    if (!li) return;
    e.preventDefault();
    const s = menuSelect(Number(li.dataset.i));
    if (s) sound(s);
  });
}

function valueHtml(row: MenuRow, s: Settings): string {
  if (row.kind !== 'setting') return '';
  if (row.key === 'volume') {
    const pct = (s.volume / VOLUME_MAX) * 100;
    return `<span class="vol"><button data-vol="-1" aria-label="音量を下げる">◀</button><span class="bar" role="meter" aria-label="音量" aria-valuemin="0" aria-valuemax="${VOLUME_MAX}" aria-valuenow="${s.volume}"><span class="fill" style="width:${pct}%"></span></span><button data-vol="1" aria-label="音量を上げる">▶</button></span>`;
  }
  if (row.key === 'text') return `<span>${TEXT_SPEED_LABELS[s.textSpeed]}</span>`;
  return `<span>${s[row.key] ? 'オン' : 'オフ'}</span>`;
}

let last = '';

export function renderMenu(m: Menu | null, s: Settings) {
  const key = m ? JSON.stringify([m, s, progress.items]) : '';
  if (key === last) return;
  last = key;
  panel.hidden = !m;
  if (!m) return;
  const rows = menuRows(m.page);
  titleEl.textContent = PAGE_TITLES[m.page];
  help.hidden = m.page !== 'help';
  panel.classList.toggle('noted', m.page === 'items' || m.page === 'toTitle' || m.page === 'confirm');
  panel.classList.toggle('confirm', m.page === 'confirm');
  list.innerHTML = rows
    .map((r, i) => `<li data-i="${i}" class="${i === m.cursor ? 'sel' : ''}"><span>${r.label}</span>${valueHtml(r, s)}</li>`)
    .join('');
  // もちものでは、選んでいる物の説明を下に出す
  const sel = rows[m.cursor];
  // タイトルへ戻るページでは、セーブしないと消えることを出す
  const text =
    m.page === 'items' ? (sel?.kind === 'item' ? ITEMS[sel.item].desc : progress.items.length ? '' : '何も持っていない。')
    : m.page === 'toTitle' ? TO_TITLE_NOTE
    : m.confirm ? confirmText(m.confirm.pending)
    : '';
  // 上書きの確認は、何を聞いているか先に読めるよう「はい・いいえ」の上に出す。ほかの説明は下
  if (m.page === 'confirm') list.before(note);
  else list.after(note);
  note.textContent = text;
  note.hidden = !text;
}
