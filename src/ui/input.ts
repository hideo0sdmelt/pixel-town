/*
 * キーボードと画面の十字キー・A ボタン。
 */
import { DIR_LIST, type Dir } from '../logic/dir';

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  W: 'up', S: 'down', A: 'left', D: 'right',
};
const ACTION_KEYS = [' ', 'Enter', 'z', 'Z'];

/** 押されている向き（最後に押したものが末尾） */
const held: Dir[] = [];
/** 一瞬だけ押された向き（押してすぐ離しても 1 歩進めるため） */
let tap: Dir | null = null;

function press(d: Dir) {
  release(d);
  held.push(d);
  tap = d;
}

function release(d: Dir) {
  const i = held.indexOf(d);
  if (i >= 0) held.splice(i, 1);
}

/** 次に歩く向き。読むと tap は消える */
export function nextDir(): Dir | null {
  const d = held.length ? held[held.length - 1] : tap;
  tap = null;
  return d;
}

export function clearTap() {
  tap = null;
}

export function initInput(onAction: () => void) {
  addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const d = KEYS[e.key];
    if (d) {
      e.preventDefault();
      press(d);
      return;
    }
    if (ACTION_KEYS.includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) onAction();
    }
  });
  addEventListener('keyup', (e) => {
    const d = KEYS[e.key];
    if (d) release(d);
  });
  addEventListener('blur', () => {
    held.length = 0;
  });

  for (const d of DIR_LIST) {
    const b = document.getElementById(d)!;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      b.setPointerCapture?.(e.pointerId);
      press(d);
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, () => release(d));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  document.getElementById('act')!.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    onAction();
  });
}
