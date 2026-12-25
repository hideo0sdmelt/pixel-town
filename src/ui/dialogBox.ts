/*
 * 会話ボックスと遊び方の案内（DOM）。会話の状態に合わせて表示を変えるだけ。
 */
import { choosing, type Dialog } from '../logic/dialog';

const box = document.getElementById('box')!;
const nameEl = document.getElementById('name')!;
const txt = document.getElementById('txt')!;
const more = document.getElementById('more')!;
const hint = document.getElementById('hint')!;
const choices = document.getElementById('choices')!;
let lastChoices = '';

function setText(el: HTMLElement, s: string) {
  if (el.textContent !== s) el.textContent = s;
}

function setHidden(el: HTMLElement, hidden: boolean) {
  if (el.hidden !== hidden) el.hidden = hidden;
}

export function renderDialogBox(d: Dialog | null) {
  setHidden(box, !d);
  renderChoices(d);
  if (!d) return;
  setText(nameEl, d.name);
  setHidden(nameEl, !d.name);
  const p = d.pages[d.i];
  setText(txt, p.slice(0, d.n).join(''));
  setHidden(more, d.n < p.length || choosing());
}

/** 「はい・いいえ」などの選択肢（最後のページを出し終えてから出す） */
function renderChoices(d: Dialog | null) {
  const c = d && choosing() ? d.choice : null;
  const key = c ? `${c.options.join('/')}:${c.cursor}` : '';
  if (key === lastChoices) return;
  lastChoices = key;
  setHidden(choices, !c);
  if (!c) return;
  choices.innerHTML = c.options.map((o, i) => `<li data-i="${i}" class="${i === c.cursor ? 'sel' : ''}">${o}</li>`).join('');
}

/** 選択肢を直接押したとき */
export function initChoices(onPick: (i: number) => void) {
  choices.addEventListener('pointerdown', (e) => {
    const li = (e.target as HTMLElement).closest<HTMLElement>('li[data-i]');
    if (!li) return;
    e.preventDefault();
    onPick(Number(li.dataset.i));
  });
}

/**
 * ゲーム画面を押したとき、会話を進める。選択肢が出ている間は、選択肢そのものを押してもらう。
 * 押し始めたときに会話が出ていた場合だけ進める（選択肢を押した指で、次の会話まで進めないように）
 */
export function initTapToAdvance(isTalking: () => boolean, onTap: () => void) {
  const screen = box.parentElement!;
  let armed = false;
  screen.addEventListener('pointerdown', () => (armed = isTalking() && !choosing()));
  screen.addEventListener('click', () => {
    if (armed && isTalking() && !choosing()) onTap();
    armed = false;
  });
}

/** 「A を押すと話す・調べる」の案内を消す */
export function hideHint() {
  hint.classList.add('gone');
}
