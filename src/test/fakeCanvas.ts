/*
 * テスト用の canvas の代わり。塗った色を 1 ピクセルずつ覚える。
 * 描画の層が使う機能だけを持つ。半透明の色（rgba）は下の色を変えないものとして扱う。
 */
export interface FakeCanvas {
  width: number;
  height: number;
  getContext(): unknown;
  /** drawImage で描いた絵と、その左上 */
  drawn: { img: unknown; x: number; y: number }[];
  /** その色のピクセルの数 */
  count(color: string): number;
  /** 範囲の中で、何か塗ってあるピクセルの数 */
  painted(x: number, y: number, w: number, h: number): number;
  /** 範囲の中でいちばん多い色 */
  mainColor(x: number, y: number, w: number, h: number): string | undefined;
  /** 塗ってあるところの形 */
  shape(): string;
  pixels: (string | undefined)[];
}

export function fakeCanvas(w = 0, h = 0): FakeCanvas {
  let [W, H] = [w, h];
  let ox = 0, oy = 0, flip = 1;
  let pixels: (string | undefined)[] = new Array(W * H).fill(undefined);
  const reset = () => { pixels = new Array(W * H).fill(undefined); ox = oy = 0; flip = 1; };
  const area = (x: number, y: number, aw: number, ah: number) => {
    const out: (string | undefined)[] = [];
    for (let j = y; j < y + ah; j++) for (let i = x; i < x + aw; i++) out.push(pixels[j * W + i]);
    return out;
  };
  const put = (x: number, y: number, c: string | undefined) => {
    const px = ox + (flip < 0 ? -x - 1 : x), py = oy + y;
    if (c && px >= 0 && py >= 0 && px < W && py < H) pixels[py * W + px] = c;
  };
  const drawn: FakeCanvas['drawn'] = [];
  const ctx = {
    fillStyle: '',
    globalAlpha: 1,
    fillRect(x: number, y: number, rw: number, rh: number) {
      if (ctx.fillStyle.startsWith('rgba') || ctx.globalAlpha < 1) return;
      for (let j = Math.floor(y); j < y + rh; j++) for (let i = Math.floor(x); i < x + rw; i++) put(i, j, ctx.fillStyle);
    },
    translate(x: number, y: number) { ox += x * flip; oy += y; },
    scale(x: number) { flip *= Math.sign(x); },
    drawImage(img: FakeCanvas, x: number, y: number) {
      drawn.push({ img, x, y });
      // 画面に入るところだけ写す
      const x0 = flip < 0 ? 0 : Math.max(0, -ox - x), x1 = flip < 0 ? img.width : Math.min(img.width, W - ox - x);
      for (let j = Math.max(0, -oy - y); j < Math.min(img.height, H - oy - y); j++) for (let i = x0; i < x1; i++) put(x + i, y + j, img.pixels[j * img.width + i]);
    },
  };
  return {
    get width() { return W; },
    set width(v) { W = v; reset(); },
    get height() { return H; },
    set height(v) { H = v; reset(); },
    get pixels() { return pixels; },
    drawn,
    getContext: () => ctx,
    count: (color) => pixels.filter((c) => c === color).length,
    painted: (x, y, aw, ah) => area(x, y, aw, ah).filter(Boolean).length,
    mainColor(x, y, aw, ah) {
      const n = new Map<string | undefined, number>();
      for (const c of area(x, y, aw, ah)) n.set(c, (n.get(c) ?? 0) + 1);
      return [...n].reduce((a, b) => (b[1] > a[1] ? b : a))[0];
    },
    shape: () => pixels.map((c) => (c ? '#' : '.')).join(''),
  };
}
