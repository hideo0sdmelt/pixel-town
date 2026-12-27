/*
 * データの検査。地図や町の人、ワープ、イベントのフラグに、書き間違いがないかを確かめる。
 * 場面を足したり地図を直したりしたら、まずこれが通るかを見る。
 */
import { describe, expect, it } from 'vitest';
import { ITEMS } from '../data/items';
import { SCENE_NAMES } from '../data/sceneNames';
import { HERO, SCENES, START_SCENE } from '../data/scenes';
import type { SceneDef } from '../data/types';
import { collectFlags } from '../logic/flags';
import { resetProgress } from '../logic/progress';
import { sceneById, solidIn, syncScene } from '../logic/world';

const defs = Object.values(SCENES) as SceneDef[];
/** 続く壁に見える記号。物（岩・たる・看板など）は、行き止まりだと見て分かるので入れない */
const WALLS: Record<SceneDef['tileset'], string> = { town: 'TC', inn: 'XwvF', cave: '#la' };
const inBounds = (d: SceneDef, x: number, y: number) => x >= 0 && y >= 0 && y < d.map.length && x < d.map[0].length;

describe.each(defs.map((d) => [d.id, d] as const))('場面 %s', (_id, d) => {
  const s = sceneById(d.id);

  it('地図の行の長さがそろっている', () => {
    for (const [i, row] of d.map.entries()) expect(row.length, `${i} 行目`).toBe(d.map[0].length);
  });

  it('名前がある', () => {
    expect(SCENE_NAMES[d.id]).toBeTruthy();
  });

  it('置く物・建物・調べるマスが地図の中にある', () => {
    for (const [c, x, y] of d.placements ?? []) expect(inBounds(d, x, y), `${c} @${x},${y}`).toBe(true);
    for (const b of d.buildings ?? []) {
      expect(inBounds(d, b.x, b.y) && inBounds(d, b.x + b.w - 1, b.y + b.h - 1), `建物 @${b.x},${b.y}`).toBe(true);
      expect(b.door >= b.x && b.door < b.x + b.w, `建物 @${b.x},${b.y} の扉`).toBe(true);
    }
    for (const k of Object.keys(d.spots ?? {})) {
      const [x, y] = k.split(',').map(Number);
      expect(inBounds(d, x, y), `spot ${k}`).toBe(true);
    }
  });

  it('看板の文字は、看板（s）のマスに書いてある', () => {
    for (const k of Object.keys(d.signs ?? {})) {
      const [x, y] = k.split(',').map(Number);
      expect(s.map[y]?.[x], `看板 ${k}`).toBe('s');
    }
  });

  it('町の人は通れるマスにいて、重なっていない', () => {
    const seen = new Set<string>();
    for (const n of d.npcs) {
      const at = `${n.x},${n.y}`;
      expect(solidIn(s, n.x, n.y), `${n.name ?? n.look.kind} @${at} が通れないマスにいる`).toBe(false);
      expect(seen.has(at), `${at} に 2 人いる`).toBe(false);
      seen.add(at);
    }
  });

  it('落ちている物は、地形で通れないマスには置かれていない', () => {
    for (const p of d.pickups ?? []) {
      expect(inBounds(d, p.x, p.y)).toBe(true);
      expect(d.solid.includes(s.map[p.y][p.x]), `${p.item} @${p.x},${p.y}`).toBe(false);
      expect(ITEMS[p.item]).toBeTruthy();
    }
  });

  it('条件つきの地図の変化と、踏むと始まるマスが地図の中にある', () => {
    for (const [c, x, y] of (d.changes ?? []).flatMap((v) => v.put)) expect(inBounds(d, x, y), `${c} @${x},${y}`).toBe(true);
    for (const t of d.triggers ?? []) if (t.on === 'step') for (const [x, y] of t.at) expect(inBounds(d, x, y), `踏むマス ${x},${y}`).toBe(true);
  });

  it('イベントの who で指す人が、その場面にいる', () => {
    const keys = d.npcs.flatMap((n) => (n.key ? [n.key] : []));
    expect(new Set(keys).size, 'key が重なっている').toBe(keys.length);
    // データの中の who と face を全部たどる
    const whos: string[] = [];
    JSON.stringify(d, (k, v) => {
      if ((k === 'who' || k === 'face') && typeof v === 'string') whos.push(v);
      return v;
    });
    for (const w of whos) expect(['hero', ...keys]).toContain(w);
  });

  it('左右と下に、先へ進めそうに見える 1 マスだけのくぼみがない', () => {
    // 地図が変わる前と、全部変わったあとの両方を見る
    for (const flags of [[], (d.changes ?? []).flatMap((c) => c.if.flag ?? [])]) {
      resetProgress(flags);
      syncScene(s);
      const blocked = (x: number, y: number) => solidIn(s, x, y);
      const wall = (x: number, y: number) => blocked(x, y) && inBounds(d, x, y) && (!!s.bmap[y][x] || WALLS[d.tileset].includes(s.map[y][x]));
      const nooks: string[] = [];
      for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) {
        if (blocked(x, y) || d.warps.some((w) => w.x === x && w.y === y)) continue;
        for (const [name, dx, dy] of [['左', -1, 0], ['右', 1, 0], ['下', 0, 1]] as const) {
          if (d.warps.some((w) => w.x === x + dx && w.y === y + dy)) continue;
          if (wall(x + dx, y + dy) && blocked(x + dy, y + dx) && blocked(x - dy, y - dx)) nooks.push(`${x},${y} の${name}`);
        }
      }
      resetProgress();
      syncScene(s);
      expect(nooks, `フラグ [${flags}]`).toEqual([]);
    }
  });

  it('ワープは地図の中か、端のすぐ外にあり、行き先は通れるマス', () => {
    for (const w of d.warps) {
      const W = d.map[0].length, H = d.map.length;
      const nearEdge = w.x >= -1 && w.y >= -1 && w.x <= W && w.y <= H;
      expect(nearEdge, `ワープ @${w.x},${w.y}`).toBe(true);
      const to = sceneById(w.to);
      expect(to, `行き先 ${w.to}`).toBeTruthy();
      expect(solidIn(to, w.tx, w.ty), `${d.id} → ${w.to} の行き先 ${w.tx},${w.ty} が通れない`).toBe(false);
    }
  });
});

describe('全体', () => {
  it('始まりの場所は通れるマス', () => {
    expect(solidIn(sceneById(START_SCENE), HERO.x, HERO.y)).toBe(false);
  });

  it('条件に使うフラグは、どこかで立つ', () => {
    const { used, set } = collectFlags(defs);
    // 「話した」フラグは話しかけると立つ
    const missing = [...used].filter((f) => !set.has(f) && !f.startsWith('talked:'));
    expect(missing, '立つところのないフラグ').toEqual([]);
  });
});
