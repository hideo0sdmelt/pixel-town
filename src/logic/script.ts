/*
 * イベントを 1 手ずつ実行する。会話の表示や歩き終わりを待ちながら進む。
 * 効果音と曲は onScriptSound・onScriptMusic で外（main.ts）に知らせる。処理の層は音に直接さわらない。
 */
import type { SfxId, SongId, Step } from '../data/types';
import { dlg, lastChoice, openDialog } from './dialog';
import type { Dir } from './dir';
import { endEffects, fading, fx, startFade } from './effects';
import type { Entity } from './entities';
import { firstStep } from './path';
import { check, clearFlag, giveItem, setFlag, takeItem } from './progress';
import { startWarp, warping } from './warp';
import { hero, scene, step as walkStep, syncScene } from './world';

/** 歩かせている途中の動き。next は次の 1 歩（着いたら 'here'、道がなければ null） */
interface Walk {
  e: Entity;
  next: () => Dir | 'here' | null;
  /** 1 歩進んだとき */
  stepped: () => void;
  /** ふさがっていて 1 歩をあきらめたとき。続けるなら true */
  gaveUp: () => boolean;
  /** 着いたとき */
  arrived: () => void;
}

interface Run {
  /** 実行中の手の並び（if や ask で入れ子になる） */
  frames: { steps: Step[]; i: number }[];
  /** 相手（話しかけた町の人。いなければ null） */
  npc: Entity | null;
  name: string;
  /** このイベントで動かした人。終わるまで、うろうろさせない */
  actors: Set<Entity>;
  /** 待っている秒数 */
  wait: number;
  walk: Walk | null;
  /** ふさがっていて待った秒数 */
  blocked: number;
  /** 答えを待っている「はい・いいえ」 */
  asking: Extract<Step, { ask: string[] }> | null;
  /** 曲を変えたか（終わったら場面の曲に戻す） */
  music: boolean;
}

/** 向きを変えるときの間（秒） */
const TURN_WAIT = 0.12;
/** 歩く先がふさがっているとき、あきらめるまでの秒数 */
const GIVE_UP = 1.5;

export type MusicCue = SongId | 'none' | 'scene';

let run: Run | null = null;
let soundHook: (id: SfxId) => void = () => {};
let musicHook: (cue: MusicCue) => void = () => {};

export const scriptRunning = () => !!run;

export function onScriptSound(f: (id: SfxId) => void) {
  soundHook = f;
}

export function onScriptMusic(f: (cue: MusicCue) => void) {
  musicHook = f;
}

export function runScript(steps: Step[], npc: Entity | null, name = '') {
  run = { frames: [{ steps, i: 0 }], npc, name, actors: new Set(), wait: 0, walk: null, blocked: 0, asking: null, music: false };
  if (npc) hold(run, npc);
}

function hold(r: Run, e: Entity) {
  if (e.hero) return;
  r.actors.add(e);
  e.talking = true;
}

function finish(r: Run) {
  for (const e of r.actors) {
    e.talking = false;
    e.timer = 1.5 + Math.random() * 2;
  }
  if (r.music) musicHook('scene');
  endEffects();
  run = null;
}

/** 手の who が指す人。省いてあれば相手。今の場面にいなければ null */
function actorOf(r: Run, s: Step): Entity | null {
  const who = 'who' in s ? s.who : undefined;
  return who ? find(who) : r.npc && scene().ents.includes(r.npc) ? r.npc : null;
}

const find = (key: string) => scene().ents.find((e) => e.key === key) ?? null;

/** e を to のほうへ向ける */
function faceTo(e: Entity, to: Entity) {
  const dx = to.x - e.x;
  const dy = to.y - e.y;
  if (!dx && !dy) return;
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

/** 決まった向きに歩く */
function walkDirs(e: Entity, dirs: Dir[]): Walk {
  const rest = [...dirs];
  return {
    e,
    next: () => rest[0] ?? 'here',
    stepped: () => void rest.shift(),
    gaveUp: () => (rest.shift(), true),
    arrived: () => {},
  };
}

/** 道を探して歩く。人がよけたり動いたりするので、1 歩ごとに探し直す */
function walkTo(e: Entity, to: Extract<Step, { goto: unknown }>['goto']): Walk {
  const [gx, gy] = to === 'home' ? [e.home.x, e.home.y] : to === 'hero' ? [0, 0] : to;
  const goal =
    to === 'hero'
      ? (x: number, y: number) => Math.abs(x - hero.x) + Math.abs(y - hero.y) === 1
      : (x: number, y: number) => x === gx && y === gy;
  return {
    e,
    next: () => firstStep(e, goal),
    stepped: () => {},
    gaveUp: () => false,
    arrived: () => {
      if (to === 'hero') faceTo(e, hero);
      if (to === 'home') e.dir = e.home.dir;
    },
  };
}

/** 1 手を実行する。e はその手で動かす人 */
function exec(r: Run, s: Step, e: Entity | null) {
  if ('say' in s) openDialog(s.name ?? (s.who ? (e?.name ?? '') : r.name), s.say);
  else if ('ask' in s) {
    openDialog(s.name ?? (s.who ? (e?.name ?? '') : r.name), s.ask, null, ['はい', 'いいえ']);
    r.asking = s;
  } else if ('set' in s) setFlag(s.set);
  else if ('unset' in s) clearFlag(s.unset);
  else if ('give' in s) giveItem(s.give);
  else if ('take' in s) takeItem(s.take);
  else if ('sound' in s) soundHook(s.sound);
  else if ('wait' in s) r.wait = s.wait;
  else if ('fade' in s) startFade(s.fade, s.time, s.color);
  else if ('shake' in s) fx.shake = s.shake;
  else if ('tint' in s) fx.tint = s.tint;
  else if ('music' in s) {
    r.music = s.music !== 'scene';
    musicHook(s.music);
  } else if ('warp' in s) startWarp({ x: hero.x, y: hero.y, to: s.warp, tx: s.tx, ty: s.ty, dir: s.dir });
  else if ('faceHero' in s) {
    if (e) faceTo(e, hero);
  } else if ('face' in s) {
    const to = find(s.face);
    if (e && to) faceTo(e, to);
  } else if ('turn' in s) {
    // 向きを 1 つ変えるごとに少し待つ。残りは同じ形の手として積み直す
    if (e && s.turn.length) {
      e.dir = s.turn[0];
      r.wait = TURN_WAIT;
      if (s.turn.length > 1) r.frames.push({ steps: [{ ...s, turn: s.turn.slice(1) }], i: 0 });
    }
  } else if ('walk' in s) {
    if (e) r.walk = walkDirs(e, s.walk);
  } else if ('goto' in s) {
    if (!e) return;
    if ('nowait' in s) e.goingHome = true;
    else {
      e.rush = s.speed ?? 1;
      r.walk = walkTo(e, s.goto);
    }
  } else if ('if' in s) {
    const branch = check(s.if) ? s.then : s.else;
    if (branch?.length) r.frames.push({ steps: branch, i: 0 });
  }
  // フラグや持ち物で変わる地図・人・見た目を、次の手の前に直す
  if ('set' in s || 'unset' in s || 'give' in s || 'take' in s) syncScene(scene());
}

/** 歩きを進める。終わったら r.walk を空にする */
function updateWalk(r: Run, w: Walk, dt: number) {
  const d = w.next();
  if (d === 'here') {
    w.arrived();
    r.walk = null;
    r.blocked = 0;
  } else if (d && walkStep(w.e, d)) {
    w.stepped();
    r.blocked = 0;
  } else if ((r.blocked += dt) > GIVE_UP) {
    r.blocked = 0;
    if (!w.gaveUp()) r.walk = null;
  }
  if (!r.walk) w.e.rush = 1;
}

/** 毎フレーム呼ぶ。待つものがなくなるまで手を進める */
export function updateScript(dt: number) {
  for (let guard = 0; run && guard < 100; guard++) {
    const r = run;
    if (dlg || warping() || fading()) return;
    if (r.asking) {
      const a = r.asking;
      r.asking = null;
      r.frames.push({ steps: lastChoice === 0 ? a.yes : a.no, i: 0 });
      continue;
    }
    if (r.wait > 0) {
      r.wait -= dt;
      return;
    }
    if (r.walk) {
      if (r.walk.e.moving) return;
      updateWalk(r, r.walk, dt);
      if (r.walk) return;
      continue;
    }
    const f = r.frames[r.frames.length - 1];
    if (!f) {
      finish(r);
      return;
    }
    if (f.i >= f.steps.length) {
      r.frames.pop();
      continue;
    }
    const s = f.steps[f.i];
    const e = actorOf(r, s);
    if (e) hold(r, e);
    // うろうろして歩いている途中なら、次のマスに着くまで待つ
    if (e?.moving) return;
    f.i++;
    exec(r, s, e);
  }
}
