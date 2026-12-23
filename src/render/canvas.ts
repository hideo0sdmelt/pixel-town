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

/** 左右反転した複製を作る */
export function flipped(src: HTMLCanvasElement) {
  const c = makeCanvas(src.width, src.height);
  const x = c.getContext('2d')!;
  x.translate(src.width, 0);
  x.scale(-1, 1);
  x.drawImage(src, 0, 0);
  return c;
}
