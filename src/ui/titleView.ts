/*
 * タイトル画面（DOM）。タイトルの状態に合わせて表示を変えるだけ。
 */
import { TITLE_ITEMS, titleSelect, type Title } from '../logic/title';

const panel = document.getElementById('titlePanel')!;
const list = document.getElementById('titleList')!;
const note = document.getElementById('titleNote')!;
const LABELS = { new: 'はじめから', continue: 'つづきから' };

/** onPick(started)：項目が押されたとき。started は始まったかどうか */
export function initTitleView(onPick: (started: boolean) => void) {
  list.addEventListener('pointerdown', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]');
    if (!li) return;
    e.preventDefault();
    onPick(titleSelect(Number(li.dataset.i)));
  });
}

let last = '';

export function renderTitle(t: Title | null) {
  const key = t ? `${t.cursor}:${t.canContinue}:${t.note}` : '';
  if (key === last) return;
  last = key;
  panel.hidden = !t;
  if (!t) return;
  note.textContent = t.note;
  list.innerHTML = TITLE_ITEMS.map((item, i) => {
    const off = item === 'continue' && !t.canContinue;
    return `<li data-i="${i}" class="${i === t.cursor ? 'sel' : ''}${off ? ' off' : ''}">${LABELS[item]}</li>`;
  }).join('');
}
