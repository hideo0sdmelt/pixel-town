/*
 * キーボードと画面の十字キー・A・B・MENU ボタン。
 */
import { DIR_LIST, type Dir } from '../logic/dir';

const KEYS: Record<string, Dir> = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', s: 'down', a: 'left', d: 'right',
  W: 'up', S: 'down', A: 'left', D: 'right',
};
const ACTION_KEYS = [' ', 'Enter', 'z', 'Z'];
const MENU_KEYS = ['x', 'X', 'Escape'];

export interface InputHandlers {
  /** A ボタン */
  onAction(): void;
  /** MENU ボタン */
  onMenu(): void;
  /** 向きのキーを押した瞬間（メニューの操作に使う） */
  onDirPress(d: Dir): void;
  /** 何か操作があったとき（音を出せるようにするため） */
  onGesture(): void;
}

/** 押されている向き（最後に押したものが末尾） */
const held: Dir[] = [];
/** 一瞬だけ押された向き（押してすぐ離しても 1 歩進めるため） */
let tap: Dir | null = null;
let dashKey = false;
let dashButton = false;
let handlers: InputHandlers;

function press(d: Dir) {
  release(d);
  held.push(d);
  tap = d;
  handlers.onDirPress(d);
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

/** Shift か B ボタンを押している間はダッシュ */
export const dashing = () => dashKey || dashButton;

/** 押している間だけ効くボタン */
function holdButton(b: HTMLElement, down: () => void, up: () => void) {
  b.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    b.setPointerCapture?.(e.pointerId);
    down();
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(ev, up);
  b.addEventListener('contextmenu', (e) => e.preventDefault());
}

export function initInput(h: InputHandlers) {
  handlers = h;
  addEventListener('keydown', (e) => {
    h.onGesture();
    if (e.key === 'Shift') {
      dashKey = true;
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const d = KEYS[e.key];
    if (d) {
      e.preventDefault();
      press(d);
      return;
    }
    if (ACTION_KEYS.includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) h.onAction();
    } else if (MENU_KEYS.includes(e.key)) {
      e.preventDefault();
      if (!e.repeat) h.onMenu();
    }
  });
  addEventListener('keyup', (e) => {
    if (e.key === 'Shift') dashKey = false;
    const d = KEYS[e.key];
    if (d) release(d);
  });
  addEventListener('blur', () => {
    held.length = 0;
    dashKey = dashButton = false;
  });
  addEventListener('pointerdown', () => h.onGesture(), { capture: true });

  for (const d of DIR_LIST) holdButton(document.getElementById(d)!, () => press(d), () => release(d));
  holdButton(document.getElementById('dash')!, () => (dashButton = true), () => (dashButton = false));
  for (const [id, f] of [['act', h.onAction], ['menuBtn', h.onMenu]] as const) {
    document.getElementById(id)!.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      f();
    });
  }
}
