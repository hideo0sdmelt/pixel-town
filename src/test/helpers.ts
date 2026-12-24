/*
 * テスト用の道具。処理の層の状態はモジュールの中にあるので、テストごとに読み込み直して空にする。
 */
import { vi } from 'vitest';
import { DIRS, DIR_LIST, type Dir } from '../logic/dir';
import type { Entity } from '../logic/entities';

/** ゲームの処理の層を、まっさらな状態で読み込む */
export async function freshGame() {
  vi.resetModules();
  const [world, progress, interact, script, dialog, entities, save, title, menu, cheats, effects, warp, triggers, path] = await Promise.all([
    import('../logic/world'),
    import('../logic/progress'),
    import('../logic/interact'),
    import('../logic/script'),
    import('../logic/dialog'),
    import('../logic/entities'),
    import('../logic/save'),
    import('../logic/title'),
    import('../logic/menu'),
    import('../logic/cheats'),
    import('../logic/effects'),
    import('../logic/warp'),
    import('../logic/triggers'),
    import('../logic/path'),
  ]);
  return { world, progress, interact, script, dialog, entities, save, title, menu, cheats, effects, warp, triggers, path };
}

export type Game = Awaited<ReturnType<typeof freshGame>>;

/** ブラウザの localStorage の代わり（中身はメモリに置く） */
export function memoryStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() {
      return m.size;
    },
    clear: () => m.clear(),
    getItem: (k) => m.get(k) ?? null,
    key: (i) => [...m.keys()][i] ?? null,
    removeItem: (k) => void m.delete(k),
    setItem: (k, v) => void m.set(k, String(v)),
  };
}

/** (tx, ty) の隣の空いているマスに主人公を置き、そちらを向かせる。置けた向きを返す */
export function standFacing(g: Game, tx: number, ty: number): Dir {
  const { world } = g;
  for (const d of DIR_LIST) {
    const [dx, dy] = DIRS[d];
    const x = tx - dx;
    const y = ty - dy;
    if (world.free(x, y, world.hero)) {
      world.enterScene(world.scene().def.id, x, y, d);
      return d;
    }
  }
  throw new Error(`${tx},${ty} の隣に立てる場所がない`);
}

/** 町の人を名前で探す */
export function npcNamed(g: Game, name: string) {
  const e = g.world.scene().ents.find((n) => n.name === name);
  if (!e) throw new Error(`${name} がいない`);
  return e;
}

/**
 * イベントを最後まで進める。出た会話のページを順に返す。
 * 「はい・いいえ」は answers の順に答える（0 がはい）
 */
export function play(g: Game, answers: number[] = []): string[] {
  const shown: string[] = [];
  for (let guard = 0; guard < 1000; guard++) {
    for (const e of g.world.scene().ents) g.entities.move(e, 0.2);
    g.effects.updateEffects(0.2);
    g.script.updateScript(0.2);
    g.warp.updateWarp(0.2);
    const d = g.dialog.dlg;
    if (d) {
      d.n = d.pages[d.i].length;
      shown.push(d.pages[d.i].join(''));
      if (d.choice && g.dialog.choosing()) d.choice.cursor = answers.shift() ?? 0;
      g.dialog.advanceDialog();
      continue;
    }
    if (!g.script.scriptRunning()) return shown;
  }
  throw new Error('イベントが終わらない');
}

/** 主人公が目の前を調べる（話しかける）。イベントなら最後まで進めて、出たページを返す */
export function talk(g: Game, answers: number[] = []): string[] {
  const r = g.interact.examine(g.world.hero);
  if (!r) return [];
  if (r.script) {
    g.script.runScript(r.script, r.npc, r.name);
    return play(g, answers);
  }
  if (r.npc) r.npc.talking = false;
  return r.pages;
}

/** イベントのあと、自分で元の場所へ戻る人を、着くまで歩かせる */
export function walkHome(g: Game, e: Entity) {
  for (let i = 0; i < 500 && e.goingHome; i++) {
    g.path.goHome(e);
    g.entities.move(e, 0.05);
  }
  return [e.x, e.y, e.dir];
}
