/*
 * ゲーム画面の大きさを決める。
 * ドットの大きさがそろうよう、ウィンドウの幅と高さの両方に収まる、いちばん大きい整数の倍率で表示する。
 * 2 倍も入らない小さな画面（スマホなど）では、幅いっぱいに合わせる（倍率は整数でなくなる）。
 */
import { VH, VW } from '../config';

/** 画面の枠（border）の太さ × 2 */
const FRAME = 12;
/** これより大きくはしない */
const MAX_SCALE = 4;

export function initScreenScale() {
  const screen = document.querySelector<HTMLElement>('.screen')!;
  const consoleEl = screen.closest<HTMLElement>('.console')!;
  const main = consoleEl.parentElement!;

  function fit() {
    const cs = getComputedStyle(consoleEl);
    const ms = getComputedStyle(main);
    // 横：ページの余白とゲーム機の縁を除いた幅
    const padX = parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight);
    const mainX = parseFloat(ms.paddingLeft) + parseFloat(ms.paddingRight);
    const availW = Math.min(main.clientWidth, window.innerWidth) - mainX - padX - FRAME;
    // 縦：ゲーム機の上にあるもの（題名など）と、画面の下のボタンの高さを除いた高さ
    const top = consoleEl.getBoundingClientRect().top + window.scrollY;
    const below = consoleEl.offsetHeight - screen.offsetHeight;
    const availH = window.innerHeight - top - below - FRAME - 16;

    const fitScale = Math.min(availW / VW, availH / VH, MAX_SCALE);
    const widthOnly = availW / VW;
    // 2 倍以上が入るなら整数に。入らなければ、幅に合わせる（縦にはみ出したらスクロールしてもらう）
    const k = fitScale >= 2 ? Math.floor(fitScale) : Math.min(Math.max(fitScale, 2), widthOnly);
    screen.style.width = `${Math.floor(VW * k) + FRAME}px`;
    screen.style.height = `${Math.floor(VH * k) + FRAME}px`;
  }

  new ResizeObserver(fit).observe(main);
  addEventListener('resize', fit);
  fit();
}
