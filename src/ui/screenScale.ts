/*
 * ゲーム画面の大きさと、ゲーム機の形（ボタンの置き方）を決める。
 *
 * 形は 2 つ。ウィンドウの大きさから、画面を大きく映せるほうを選ぶ。
 *   縦持ち：画面の下に十字キーと A・B（スマホの縦持ちなど）
 *   横持ち：画面の左に十字キー、右に A・B（PC やスマホの横持ちなど。縦をほぼ全部、画面に使える）
 *
 * 倍率は、ドットの大きさがそろう倍率（画面の実際の画素で整数）を優先する。
 * ただしそれだと、入る大きさの 85% より小さくなってしまうときは、入る大きさいっぱいに広げる
 * （ドットの大きさが少し不ぞろいになるが、画面を大きく使うほうを選ぶ）。
 */
import { VH, VW } from '../config';

/** これより大きくはしない */
const MAX_SCALE = 8;
/** ドットのそろう倍率が、入る大きさのこの割合以上あれば、そちらを使う */
const CRISP_ENOUGH = 0.85;
/** 縦持ちで、画面の下に残す余白（ピクセル） */
const BOTTOM_ROOM = 8;

type Layout = 'tall' | 'wide';

export function initScreenScale() {
  const screen = document.querySelector<HTMLElement>('.screen')!;
  const consoleEl = screen.closest<HTMLElement>('.console')!;
  const main = consoleEl.parentElement!;
  const dpad = consoleEl.querySelector<HTMLElement>('.dpad')!;
  const right = consoleEl.querySelector<HTMLElement>('.right')!;
  const sys = consoleEl.querySelector<HTMLElement>('.sys')!;

  const px = (v: string) => parseFloat(v) || 0;

  /** その形のとき、画面（枠の内側）に使える幅と高さ */
  function room(layout: Layout) {
    consoleEl.classList.toggle('wide', layout === 'wide');
    const cs = getComputedStyle(consoleEl);
    const ms = getComputedStyle(main);
    const ss = getComputedStyle(screen);
    const frameX = px(ss.borderLeftWidth) + px(ss.borderRightWidth);
    const frameY = px(ss.borderTopWidth) + px(ss.borderBottomWidth);
    const vw = Math.min(document.documentElement.clientWidth, window.innerWidth);
    const vh = window.innerHeight;
    // ページの余白・ゲーム機の縁・画面の枠は、どちらの形でも引く
    let w = vw - px(ms.paddingLeft) - px(ms.paddingRight) - px(cs.paddingLeft) - px(cs.paddingRight) - frameX;
    let h = vh - px(ms.paddingTop) - px(cs.paddingTop) - px(cs.paddingBottom) - frameY - BOTTOM_ROOM;
    if (layout === 'wide') {
      // 左右に十字キーと A・B の列
      w -= dpad.offsetWidth + right.offsetWidth + px(cs.columnGap) * 2;
    } else {
      // 下に十字キーと A・B の段、MENU ボタン
      const pad = Math.max(dpad.offsetHeight, right.offsetHeight);
      h -= pad + px(getComputedStyle(dpad.parentElement!).marginTop) + sys.offsetHeight + px(getComputedStyle(sys).marginTop);
    }
    return { w, h, frameX, frameY };
  }

  /** 使える大きさに入る倍率 */
  function scaleFor(r: { w: number; h: number }) {
    const fit = Math.max(0.5, Math.min(r.w / VW, r.h / VH, MAX_SCALE));
    const dpr = window.devicePixelRatio || 1;
    const crisp = Math.floor(fit * dpr) / dpr;
    return crisp >= fit * CRISP_ENOUGH ? crisp : fit;
  }

  function fit() {
    const tall = room('tall');
    const wide = room('wide');
    const kTall = scaleFor(tall);
    const kWide = scaleFor(wide);
    // 大きく映せるほうの形にする（同じくらいなら縦持ち）
    const useWide = kWide > kTall * 1.05;
    const r = useWide ? wide : tall;
    const k = useWide ? kWide : kTall;
    consoleEl.classList.toggle('wide', useWide);
    screen.style.width = `${VW * k + r.frameX}px`;
    screen.style.height = `${VH * k + r.frameY}px`;
  }

  new ResizeObserver(fit).observe(main);
  addEventListener('resize', fit);
  fit();
}
