/*
 * タイトル画面（DOM）。タイトルの状態に合わせて表示を変えるだけ。
 */
import { TITLE_ITEMS, titleSelect, type Title } from '../logic/title';

const panel = document.getElementById('titlePanel')!;
const list = document.getElementById('titleList')!;
const LABELS = { new: 'はじめから', continue: 'つづきから' };

export function initTitleView(onPick: () => void) {
  list.addEventListener('pointerdown', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]');
    if (!li) return;
    e.preventDefault();
    titleSelect(Number(li.dataset.i));
    onPick();
  });
}

let last = '';

export function renderTitle(t: Title | null) {
  const key = t ? `${t.cursor}:${t.canContinue}` : '';
  if (key === last) return;
  last = key;
  panel.hidden = !t;
  if (!t) return;
  list.innerHTML = TITLE_ITEMS.map((item, i) => {
    const off = item === 'continue' && !t.canContinue;
    return `<li data-i="${i}" class="${i === t.cursor ? 'sel' : ''}${off ? ' off' : ''}">${LABELS[item]}</li>`;
  }).join('');
}
