/*
 * 会話ボックスと遊び方の案内（DOM）。会話の状態に合わせて表示を変えるだけ。
 */
import type { Dialog } from '../logic/dialog';

const box = document.getElementById('box')!;
const nameEl = document.getElementById('name')!;
const txt = document.getElementById('txt')!;
const more = document.getElementById('more')!;
const hint = document.getElementById('hint')!;

function setText(el: HTMLElement, s: string) {
  if (el.textContent !== s) el.textContent = s;
}

function setHidden(el: HTMLElement, hidden: boolean) {
  if (el.hidden !== hidden) el.hidden = hidden;
}

export function renderDialogBox(d: Dialog | null) {
  setHidden(box, !d);
  if (!d) return;
  setText(nameEl, d.name);
  setHidden(nameEl, !d.name);
  const p = d.pages[d.i];
  setText(txt, p.slice(0, d.n).join(''));
  setHidden(more, d.n < p.length);
}

/** 「A を押すと話す・調べる」の案内を消す */
export function hideHint() {
  hint.classList.add('gone');
}
