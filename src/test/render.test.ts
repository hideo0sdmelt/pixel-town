/*
 * 描画のテスト。主人公がいつも画面の真ん中にいること、地図の外の見え方、主人公の見分けやすさを確かめる。
 * Node.js には canvas がないので、塗った色を 1 ピクセルずつ覚えておくだけの代わりを使う。
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAD, T, VH, VW } from '../config';
import type { Look, SceneDef, SceneId } from '../data/types';
import { DIRS, DIR_LIST, type Dir } from '../logic/dir';
import type { Entity } from '../logic/entities';
import { fakeCanvas, type FakeCanvas } from './fakeCanvas';

/** 何も描かれていないところの色（draw() が最初に画面を塗る黒） */
const EMPTY = '#000';

async function load() {
  vi.resetModules();
  const [world, effects, draw, background, sprites, scenes] = await Promise.all([
    import('../logic/world'),
    import('../logic/effects'),
    import('../render/draw'),
    import('../render/background'),
    import('../render/sprites'),
    import('../data/scenes'),
  ]);
  return { world, effects, draw, background, sprites, defs: Object.values(scenes.SCENES) as SceneDef[], HERO: scenes.HERO };
}

let g: Awaited<ReturnType<typeof load>>;
let screen: FakeCanvas;

beforeAll(async () => {
  vi.stubGlobal('document', { createElement: () => fakeCanvas() });
  g = await load();
});
afterAll(() => vi.unstubAllGlobals());
beforeEach(() => {
  g.effects.fx.shake = 0;
  screen = fakeCanvas(VW, VH);
  g.draw.initRenderer(screen as unknown as HTMLCanvasElement);
});

const bgOf = (id: SceneId) => g.background.backgroundOf(g.world.sceneById(id)) as unknown as FakeCanvas;
const spriteOf = (look: Look, dir: Dir, frame = 0) => g.sprites.spritesOf({ look } as Entity)[dir][frame] as unknown as FakeCanvas;

/** 歩けるマスのうち、上下左右それぞれいちばん端のもの */
function extremes(id: SceneId): [number, number][] {
  const s = g.world.sceneById(id);
  const walk: [number, number][] = [];
  for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) if (!g.world.solidIn(s, x, y)) walk.push([x, y]);
  const by = (f: (p: [number, number]) => number) => walk.reduce((a, b) => (f(b) < f(a) ? b : a));
  return [by(([x]) => x), by(([x]) => -x), by(([, y]) => y), by(([, y]) => -y)];
}

/** 画面のどこに主人公の絵を描いたか */
function heroOnScreen() {
  const { hero } = g.world;
  screen.drawn.length = 0;
  g.draw.draw(0, true, false);
  const frames = g.sprites.spritesOf(hero)[hero.dir] as unknown[];
  return screen.drawn.filter((d) => frames.includes(d.img)).map((d) => [d.x, d.y]);
}

/** 主人公の絵の左上（絵は、マスより 2 ピクセル上に描く） */
const CENTER = [[VW / 2 - T / 2, VH / 2 - T / 2 - 2]];

describe('主人公はいつも画面の真ん中', () => {
  it('どの出入り口から出ても', () => {
    for (const d of g.defs) for (const w of d.warps) {
      g.world.enterScene(w.to, w.tx, w.ty, w.dir);
      expect(heroOnScreen(), `${d.id} → ${w.to}`).toEqual(CENTER);
    }
  });

  it('どの場面の端に立っても', () => {
    for (const d of g.defs) for (const [x, y] of extremes(d.id)) {
      g.world.enterScene(d.id, x, y, 'down');
      expect(heroOnScreen(), `${d.id} ${x},${y}`).toEqual(CENTER);
    }
  });

  it('マスとマスの間を歩いている途中も', () => {
    const { hero } = g.world;
    const w = g.defs[0].warps[0];
    g.world.enterScene(w.to, w.tx, w.ty, w.dir);
    const [px, py] = [hero.px, hero.py];
    for (const d of DIR_LIST) for (const t of [0.2, 0.5, 0.9]) {
      hero.px = px + DIRS[d][0] * T * t;
      hero.py = py + DIRS[d][1] * T * t;
      expect(heroOnScreen(), `${d} ${t}`).toEqual(CENTER);
    }
  });
});

describe('地図の外', () => {
  it('屋外と洞窟は、端に立っても、画面が揺れても、描いていないところが映らない', () => {
    for (const d of g.defs) {
      if (d.tileset === 'inn') continue;
      for (const [x, y] of extremes(d.id)) {
        g.world.enterScene(d.id, x, y, 'down');
        for (const [shake, clock] of [[0, 0], [1, 0.0224], [1, 0.0673]]) {
          g.effects.fx.shake = shake;
          g.draw.draw(clock, true, false);
          expect(screen.count(EMPTY), `${d.id} ${x},${y} 揺れ ${shake}`).toBe(0);
        }
      }
    }
  });

  it('屋外は、端にある道と川がそのまま外へ続く', () => {
    for (const d of g.defs) {
      if (d.tileset !== 'town') continue;
      const s = g.world.sceneById(d.id), bg = bgOf(d.id);
      const main = (x: number, y: number) => bg.mainColor((x + PAD) * T, (y + PAD) * T, T, T);
      const far = 3;
      for (let y = 0; y < s.H; y++) {
        if (s.map[y][0] === '=') expect(main(-far, y), `${d.id} 左の道 ${y}`).toBe(main(0, y));
        if (s.map[y][s.W - 1] === '=') expect(main(s.W - 1 + far, y), `${d.id} 右の道 ${y}`).toBe(main(s.W - 1, y));
      }
      for (let x = 0; x < s.W; x++) for (const c of '=~') {
        if (s.map[0][x] === c) expect(main(x, -far), `${d.id} 上 ${x}`).toBe(main(x, 0));
        if (s.map[s.H - 1][x] === c) expect(main(x, s.H - 1 + far), `${d.id} 下 ${x}`).toBe(main(x, s.H - 1));
      }
    }
  });

  it('建物の中は、部屋の外を描かない（黒のまま）', () => {
    for (const d of g.defs) {
      if (d.tileset !== 'inn') continue;
      const bg = bgOf(d.id), pad = PAD * T;
      expect(bg.painted(0, 0, bg.width, pad), `${d.id} 上`).toBe(0);
      expect(bg.painted(0, bg.height - pad, bg.width, pad), `${d.id} 下`).toBe(0);
      expect(bg.painted(0, 0, pad, bg.height), `${d.id} 左`).toBe(0);
      expect(bg.painted(bg.width - pad, 0, pad, bg.height), `${d.id} 右`).toBe(0);
    }
  });

  it('続いて見えても、外へは歩けない', () => {
    const { world } = g;
    for (const d of g.defs) {
      const s = world.sceneById(d.id);
      for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
        if (world.solidIn(s, x, y)) continue;
        for (const dir of DIR_LIST) {
          const [nx, ny] = [x + DIRS[dir][0], y + DIRS[dir][1]];
          if (nx >= 0 && ny >= 0 && nx < s.W && ny < s.H) continue;
          world.enterScene(d.id, x, y, dir);
          expect(world.canStep(world.hero, x, y, dir), `${d.id} ${x},${y} から ${dir}`).toBe(false);
        }
      }
    }
  });
});

describe('主人公の見分けやすさ', () => {
  /** 町の人の見た目（条件で変わる分も） */
  const villagers = () => g.defs.flatMap((d) => d.npcs.flatMap((n) => [n.look, ...(n.forms ?? []).flatMap((f) => f.look ?? [])])).filter((l) => l.kind === 'human');

  it('マフラーを巻いているのは主人公だけ', () => {
    expect(g.HERO.look).toHaveProperty('scarf');
    expect(villagers().length).toBeGreaterThan(0);
    for (const l of villagers()) expect(l).not.toHaveProperty('scarf');
  });

  it('どの向き・どのコマでも、マフラーの色が見え、影の形が町の人と違う', () => {
    const look = g.HERO.look;
    if (look.kind !== 'human' || !look.scarf) throw new Error('主人公にマフラーがない');
    for (const dir of DIR_LIST) for (const f of [0, 1, 2]) {
      const hero = spriteOf(look, dir, f);
      expect(hero.count(look.scarf[0]), `${dir} ${f}`).toBeGreaterThanOrEqual(10);
      for (const v of villagers()) expect(spriteOf(v, dir, f).shape(), `${dir} ${f}`).not.toBe(hero.shape());
    }
  });
});
