/*
 * タイトル画面（DOM）。タイトルの状態に合わせて表示を変えるだけ。
 */
import { SCENE_NAMES } from '../data/sceneNames';
import { menu } from '../logic/menu';
import { formatAt, type SlotInfo } from '../logic/save';
import { newestSlot, titleItems, titleSelect, type Title, type TitleItem, type TitleResult } from '../logic/title';

const panel = document.getElementById('titlePanel')!;
const list = document.getElementById('titleList')!;
const note = document.getElementById('titleNote')!;
const LABELS: Record<TitleItem, string> = {
  new: 'はじめから',
  continue: 'つづきから',
  settings: 'せってい',
  start: 'はじめる',
  cancel: 'やめる',
  resume: '中断したところから',
  load: 'セーブから',
};
/** いちばん項目の多いページの行数（少ないページは空の行で埋めて、画面がずれないようにする） */
const ROWS = 3;

/** 記録の場所と日時（「川べり 12/28 14:05」） */
const describe = (i: SlotInfo | null) => (i ? [i.scene ? SCENE_NAMES[i.scene] : '', i.at ? formatAt(i.at) : ''].filter(Boolean).join(' ') : '');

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
  const key = t ? JSON.stringify(t) : '';
  if (key === last) return;
  last = key;
  panel.hidden = !t;
  if (!t) return;
  note.textContent = t.note || t.warn;
  const rows = titleItems(t).map((item, i) => {
    const off = item === 'continue' && !t.canContinue;
    // 「つづきから」には新しいほうの場所を、どちらから続けるかを選ぶときは場所と日時を小さく添える
    const scene = newestSlot(t)?.scene;
    const info = item === 'continue' ? (scene ? SCENE_NAMES[scene] : '') : item === 'resume' ? describe(t.suspend) : item === 'load' ? describe(t.save) : '';
    const small = info ? `<small>${info}</small>` : '';
    return `<li data-i="${i}" class="${i === t.cursor ? 'sel' : ''}${off ? ' off' : ''}"><span>${LABELS[item]}</span>${small}</li>`;
  });
  while (rows.length < ROWS) rows.push('<li class="blank">　</li>');
  list.innerHTML = rows.join('');
}
