/*
 * タイトル画面（DOM）。タイトルの状態に合わせて表示を変えるだけ。
 */
import { SCENE_NAMES } from '../data/sceneNames';
import { menu } from '../logic/menu';
import { TITLE_ITEMS, titleSelect, type Title, type TitleResult } from '../logic/title';

const panel = document.getElementById('titlePanel')!;
const list = document.getElementById('titleList')!;
const note = document.getElementById('titleNote')!;
const LABELS = { new: 'はじめから', continue: 'つづきから', settings: 'せってい' };

/** onPick：項目が押されたとき、その結果を渡す */
export function initTitleView(onPick: (r: TitleResult) => void) {
  list.addEventListener('pointerdown', (e) => {
    // 設定を重ねて開いている間は、下のタイトルは押せない
    if (menu) return;
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]');
    if (!li) return;
    e.preventDefault();
    onPick(titleSelect(Number(li.dataset.i)));
  });
}

let last = '';

export function renderTitle(t: Title | null) {
  const key = t ? `${t.cursor}:${t.canContinue}:${t.savedAt}:${t.note}` : '';
  if (key === last) return;
  last = key;
  panel.hidden = !t;
  if (!t) return;
  note.textContent = t.note;
  list.innerHTML = TITLE_ITEMS.map((item, i) => {
    const off = item === 'continue' && !t.canContinue;
    // 「つづきから」には、どこから再開するかを小さく添える
    const at = item === 'continue' && t.savedAt ? `<small>${SCENE_NAMES[t.savedAt]}</small>` : '';
    return `<li data-i="${i}" class="${i === t.cursor ? 'sel' : ''}${off ? ' off' : ''}"><span>${LABELS[item]}</span>${at}</li>`;
  }).join('');
}
