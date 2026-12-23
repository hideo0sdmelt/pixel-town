/*
 * 起動とゲームループ。各層をつなぐだけで、中身はそれぞれのファイルにある。
 */
import './style.css';
import { T } from './config';
import { advanceDialog, dlg, openDialog, updateDialog } from './logic/dialog';
import { DIRS, type Dir } from './logic/dir';
import { ents, free, hero, move, step, wander } from './logic/entities';
import { examine } from './logic/interact';
import { draw, initRenderer } from './render/draw';
import { hideHint, renderDialogBox } from './ui/dialogBox';
import { clearTap, initInput, nextDir } from './ui/input';

initRenderer(document.getElementById('cv') as HTMLCanvasElement);

/** A ボタン：会話中ならページを送り、そうでなければ目の前を調べる */
function action() {
  if (dlg) {
    advanceDialog();
    return;
  }
  if (hero.moving) return;
  const r = examine(hero);
  if (!r) return;
  if (r.found) hideHint();
  openDialog(r.name, r.pages, r.npc);
}
initInput(action);

let last = 0;
let clock = 0;

function loop(ts: number) {
  const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
  last = ts;
  clock += dt;

  updateDialog(dt);
  if (dlg) {
    clearTap();
  } else if (!hero.moving) {
    const d = nextDir();
    if (d) {
      if (step(hero, d)) hideHint();
      else hero.dir = d;
    }
  }
  for (const e of ents) {
    if (!e.hero) wander(e, dt);
    move(e, dt);
  }

  draw(clock, !!dlg);
  renderDialogBox(dlg);
  requestAnimationFrame(loop);
}

/* ---------- 開始（作り直しのときは位置を引き継ぐ） ---------- */
interface Snapshot {
  x?: number;
  y?: number;
  dir?: Dir;
}

function start(d: Snapshot = {}) {
  if (Number.isInteger(d.x) && Number.isInteger(d.y) && free(d.x!, d.y!, hero)) {
    hero.x = hero.tx = d.x!;
    hero.y = hero.ty = d.y!;
    hero.px = d.x! * T;
    hero.py = d.y! * T;
  }
  if (d.dir && DIRS[d.dir]) hero.dir = d.dir;
  requestAnimationFrame(loop);
}

const hot = window.claude?.hot;
try {
  hot?.snapshot?.(() => ({ x: hero.x, y: hero.y, dir: hero.dir }));
} catch {
  // 公開先にこの仕組みがなくても動くようにする
}
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
