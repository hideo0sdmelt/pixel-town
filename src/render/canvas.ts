import { PAD, T } from '../config';

/** 四角を 1 つ塗る */
export function fill(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

export function makeCanvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

/** 背景用の canvas。まわりに PAD マスの余白があり、地図の左上が (0, 0) になるようにずらしてある */
export function makeBackground(W: number, H: number) {
  const c = makeCanvas((W + PAD * 2) * T, (H + PAD * 2) * T);
  c.getContext('2d')!.translate(PAD * T, PAD * T);
  return c;
}

/** 左右反転した複製を作る */
export function flipped(src: HTMLCanvasElement) {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d')!;
  x.translate(src.width, 0);
  x.scale(-1, 1);
  x.drawImage(src, 0, 0);
  return c;
}

/** マスごとに決まった乱数（毎回同じ模様になる） */
export function rnd(x: number, y: number, i: number) {
  let h = (x * 374761393 + y * 668265263 + i * 362437) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
