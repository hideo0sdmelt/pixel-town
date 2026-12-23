/*
 * イベントを 1 手ずつ実行する。会話の表示や歩き終わりを待ちながら進む。
 * 効果音は onSound で外（main.ts）に知らせる。処理の層は音に直接さわらない。
 */
import type { SfxId, Step } from '../data/types';
import { dlg, lastChoice, openDialog } from './dialog';
import type { Dir } from './dir';
import type { Entity } from './entities';
import { giveItem, setFlag, takeItem, check } from './progress';
import { hero, step as walkStep } from './world';

interface Run {
  /** 実行中の手の並び（if や ask で入れ子になる） */
  frames: { steps: Step[]; i: number }[];
  /** 話しかけた相手（いなければ null） */
  npc: Entity | null;
  name: string;
  /** 待っている秒数 */
  wait: number;
  /** 歩かせている途中の残りの向き */
  walk: Dir[];
  /** ふさがっていて待った秒数 */
  blocked: number;
  /** 答えを待っている「はい・いいえ」 */
  asking: Extract<Step, { ask: string[] }> | null;
}

/** 向きを変えるときの間（秒） */
const TURN_WAIT = 0.12;
/** 歩く先がふさがっているとき、あきらめるまでの秒数 */
const GIVE_UP = 1.5;

let run: Run | null = null;
let soundHook: (id: SfxId) => void = () => {};

export const scriptRunning = () => !!run;

export function onScriptSound(f: (id: SfxId) => void) {
  soundHook = f;
}

export function runScript(steps: Step[], npc: Entity | null, name = '') {
  run = { frames: [{ steps, i: 0 }], npc, name, wait: 0, walk: [], blocked: 0, asking: null };
  if (npc) npc.talking = true;
}

function finish() {
  if (run?.npc) {
    run.npc.talking = false;
    run.npc.timer = 1.5 + Math.random() * 2;
  }
  run = null;
}

/** 相手を主人公のほうへ向ける */
function faceHero(e: Entity) {
  const dx = hero.x - e.x;
  const dy = hero.y - e.y;
  e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up';
}

/** 1 手を実行する */
function exec(r: Run, s: Step) {
  const npc = r.npc;
  if ('say' in s) openDialog(s.name ?? r.name, s.say);
  else if ('ask' in s) {
    openDialog(s.name ?? r.name, s.ask, null, ['はい', 'いいえ']);
    r.asking = s;
  } else if ('set' in s) setFlag(s.set);
  else if ('give' in s) giveItem(s.give);
  else if ('take' in s) takeItem(s.take);
  else if ('sound' in s) soundHook(s.sound);
  else if ('wait' in s) r.wait = s.wait;
  else if ('faceHero' in s) {
    if (npc) faceHero(npc);
  } else if ('turn' in s) {
    // 向きを 1 つ変えるごとに少し待つ。残りは同じ形の手として積み直す
    if (npc && s.turn.length) {
      npc.dir = s.turn[0];
      r.wait = TURN_WAIT;
      if (s.turn.length > 1) r.frames.push({ steps: [{ turn: s.turn.slice(1) }], i: 0 });
    }
  } else if ('walk' in s) {
    if (npc) r.walk = [...s.walk];
  } else if ('if' in s) {
    const branch = check(s.if) ? s.then : s.else;
    if (branch?.length) r.frames.push({ steps: branch, i: 0 });
  }
}

/** 毎フレーム呼ぶ。待つものがなくなるまで手を進める */
export function updateScript(dt: number) {
  for (let guard = 0; run && guard < 100; guard++) {
    const r = run;
    if (dlg) return;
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
    if (r.walk.length && r.npc) {
      const e = r.npc;
      if (e.moving) return;
      if (walkStep(e, r.walk[0])) {
        r.walk.shift();
        r.blocked = 0;
      } else if ((r.blocked += dt) > GIVE_UP) {
        r.walk.shift();
        r.blocked = 0;
      }
      return;
    }
    if (r.npc?.moving) return;
    const f = r.frames[r.frames.length - 1];
    if (!f) {
      finish();
      return;
    }
    if (f.i >= f.steps.length) {
      r.frames.pop();
      continue;
    }
    exec(r, f.steps[f.i++]);
  }
}
