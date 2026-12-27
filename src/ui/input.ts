/*
 * キーボードと画面の十字キー・A・B・MENU ボタン。
 */
import type { Dir } from '../logic/dir';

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
  /** B ボタンか X・Esc で戻る。戻るものがなければ false */
  onCancel(): boolean;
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

/**
 * 十字キー。押したまま指を滑らせると、向きが変わる。
 * 指の位置を十字キーの真ん中から見た向きで決める。離したことにする関数を返す
 */
function initPad() {
  const pad = document.querySelector<HTMLElement>('.dpad')!;
  let pointer: number | null = null;
  let dir: Dir | null = null;

  function turn(d: Dir | null) {
    if (d === dir) return;
    if (dir) {
      release(dir);
      document.getElementById(dir)!.classList.remove('on');
    }
    dir = d;
    if (d) {
      press(d);
      document.getElementById(d)!.classList.add('on');
    }
  }

  function follow(e: PointerEvent) {
    const r = pad.getBoundingClientRect();
    const x = e.clientX - (r.left + r.width / 2);
    const y = e.clientY - (r.top + r.height / 2);
    const [ax, ay] = [Math.abs(x), Math.abs(y)];
    // 真ん中では今の向きのまま
    if (Math.max(ax, ay) < r.width * 0.1) return;
    // 斜めの境目で向きがばたつかないよう、今の向きの軸を少しだけ優先する
    const keep = 1.25;
    const horizontal = dir === 'left' || dir === 'right' ? ax * keep > ay : dir ? ax > ay * keep : ax > ay;
    turn(horizontal ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
  }

  function end() {
    pointer = null;
    turn(null);
  }

  pad.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (pointer !== null) return;
    pointer = e.pointerId;
    pad.setPointerCapture?.(e.pointerId);
    follow(e);
  });
  pad.addEventListener('pointermove', (e) => {
    if (e.pointerId === pointer) follow(e);
  });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    pad.addEventListener(ev, (e) => {
      if (e.pointerId === pointer) end();
    });
  }
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  return end;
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
      if (!e.repeat && !h.onCancel()) h.onMenu();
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
    releasePad();
  });
  addEventListener('pointerdown', () => h.onGesture(), { capture: true });

  const releasePad = initPad();
  // iPhone では、選択できない所を長押ししても近くの文字が選択されることがあるので、ボタンの上では長押しそのものを止める
  document.querySelector('.console')!.addEventListener(
    'touchstart',
    (e) => {
      if ((e.target as HTMLElement).closest('.dpad, .ab button, #menuBtn')) e.preventDefault();
    },
    { passive: false },
  );
  holdButton(document.getElementById('dash')!, () => {
    dashButton = true;
    h.onCancel();
  }, () => (dashButton = false));
  for (const [id, f] of [['act', h.onAction], ['menuBtn', h.onMenu]] as const) {
    document.getElementById(id)!.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      f();
    });
  }
}
