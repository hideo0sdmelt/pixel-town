/*
 * 場面に入ったときに、左上に少しだけ場所の名前を出す（DOM）。
 */
const el = document.getElementById('area')!;
let timer = 0;

/** 名前を出して、しばらくしたら消す */
export function showArea(name: string) {
  el.textContent = name;
  el.hidden = false;
  el.classList.remove('gone');
  clearTimeout(timer);
  timer = window.setTimeout(() => el.classList.add('gone'), 1800);
}
