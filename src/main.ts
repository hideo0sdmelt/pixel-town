/*
 * 起動とゲームループ。各層をつなぐだけで、中身はそれぞれのファイルにある。
 */
import './style.css';
import { playSong, setBgm, unlockAudio } from './audio/bgm';
import { START_SCENE } from './data/scenes';
import { advanceClock, clock, matches, pick, setClock } from './logic/clock';
import { advanceDialog, dlg, openDialog, updateDialog } from './logic/dialog';
import { DIRS, type Dir } from './logic/dir';
import { move, place } from './logic/entities';
import { examine } from './logic/interact';
import { closeMenu, menu, menuActivate, menuMove, openMenu } from './logic/menu';
import { onSettingsChange, settings, VOLUME_MAX } from './logic/settings';
import { startWarp, updateWarp, warping } from './logic/warp';
import { enterScene, free, hero, isSceneId, scene, step, syncPresence, updatePresence, wander, warpAt } from './logic/world';
import { draw, initRenderer } from './render/draw';
import { hideHint, renderDialogBox } from './ui/dialogBox';
import { clearTap, dashing, initInput, nextDir } from './ui/input';
import { initMenuView, renderMenu } from './ui/menuView';

initRenderer(document.getElementById('cv') as HTMLCanvasElement);

/** 主人公の目の前のマス */
function front(): [number, number] {
  const [dx, dy] = DIRS[hero.dir];
  return [hero.x + dx, hero.y + dy];
}

/** A ボタン：メニューや会話の中ならそれを進め、そうでなければ目の前を調べる */
function action() {
  if (warping()) return;
  if (menu) {
    menuActivate();
    return;
  }
  if (dlg) {
    advanceDialog();
    return;
  }
  if (hero.moving) return;
  const w = warpAt(...front());
  if (w) {
    hideHint();
    if (matches(w.open)) startWarp(w);
    else openDialog('', pick(w.closed) ?? ['閉まっている。']);
    return;
  }
  const r = examine(hero);
  if (!r) return;
  if (r.found) hideHint();
  openDialog(r.name, r.pages, r.npc);
}

function toggleMenu() {
  if (warping() || dlg) return;
  if (menu) closeMenu();
  else openMenu();
}

initInput({
  onAction: action,
  onMenu: toggleMenu,
  onDirPress: (d) => {
    if (menu) menuMove(d);
  },
  onGesture: unlockAudio,
});
initMenuView();

const applySettings = () => setBgm(settings.bgm, settings.volume / VOLUME_MAX);
onSettingsChange(applySettings);
applySettings();

let last = 0;
/** 起動してからの秒数（噴水や点滅などの動きに使う。ゲーム内の時計とは別） */
let time = 0;

function loop(ts: number) {
  const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
  last = ts;
  time += dt;

  updateDialog(dt);
  if (updateWarp(dt)) playSong(scene().def.music);

  const busy = !!dlg || !!menu || warping();
  // 会話・メニュー・場面の切り替えの間は時計を止める
  if (!busy) advanceClock(dt);
  updatePresence();
  if (busy) {
    clearTap();
  } else if (!hero.moving) {
    const d = nextDir();
    if (d) {
      if (step(hero, d)) {
        hideHint();
      } else {
        hero.dir = d;
        const w = warpAt(...front());
        if (w && matches(w.open)) startWarp(w);
      }
    }
  }
  hero.dash = dashing();

  // メニューを開いている間は時間を止める
  if (!menu) {
    for (const e of scene().ents) {
      if (!e.hero) wander(e, dt);
      move(e, dt);
    }
  }

  draw(time, busy, settings.minimap && !menu);
  renderDialogBox(dlg);
  renderMenu(menu, settings);
  requestAnimationFrame(loop);
}

/* ---------- 開始（作り直しのときは場面と位置を引き継ぐ） ---------- */
interface Snapshot {
  scene?: unknown;
  minutes?: number;
  x?: number;
  y?: number;
  dir?: Dir;
}

function start(d: Snapshot = {}) {
  if (Number.isFinite(d.minutes)) setClock(d.minutes! / 60);
  syncPresence();
  const id = isSceneId(d.scene) ? d.scene : START_SCENE;
  const { x, y } = hero;
  enterScene(id, x, y, hero.dir);
  if (Number.isInteger(d.x) && Number.isInteger(d.y) && free(d.x!, d.y!, hero)) place(hero, d.x!, d.y!, hero.dir);
  else if (id !== START_SCENE) enterScene(START_SCENE, x, y, hero.dir);
  if (d.dir && DIRS[d.dir]) hero.dir = d.dir;
  playSong(scene().def.music);
  requestAnimationFrame(loop);
}

// 開発中だけ、コンソールから状態をのぞけるようにする（npm run build では消える）
if (import.meta.env.DEV) Object.assign(window, { __game: { hero, scene, clock, setClock } });

const hot = window.claude?.hot;
try {
  hot?.snapshot?.(() => ({ scene: scene().def.id, x: hero.x, y: hero.y, dir: hero.dir, minutes: clock.minutes }));
} catch {
  // 公開先にこの仕組みがなくても動くようにする
}
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
