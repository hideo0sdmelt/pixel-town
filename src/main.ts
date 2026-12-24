/*
 * 起動とゲームループ。各層をつなぐだけで、中身はそれぞれのファイルにある。
 */
import './style.css';
import { playSong, setAudio, unlockAudio } from './audio/bgm';
import { playSfx } from './audio/sfx';
import { SCENE_NAMES } from './data/sceneNames';
import { START_SCENE } from './data/scenes';
import type { Warp } from './data/types';
import { advanceDialog, choosing, dlg, moveChoice, openDialog, updateDialog } from './logic/dialog';
import { DIRS, type Dir } from './logic/dir';
import { move, place } from './logic/entities';
import { examine } from './logic/interact';
import { menu, menuActivate, menuBack, menuMove, openMenu } from './logic/menu';
import { progress } from './logic/progress';
import { saveGame } from './logic/save';
import { onScriptSound, runScript, scriptRunning, updateScript } from './logic/script';
import { onSettingsChange, settings, VOLUME_MAX } from './logic/settings';
import { openTitle, title, titleActivate, titleMove, type TitleResult } from './logic/title';
import { startWarp, updateWarp, warping } from './logic/warp';
import { enterScene, free, hero, isSceneId, scene, step, wander, warpAt } from './logic/world';
import { draw, initRenderer } from './render/draw';
import { showArea } from './ui/areaBanner';
import { hideHint, initChoices, renderDialogBox } from './ui/dialogBox';
import { clearTap, dashing, initInput, nextDir } from './ui/input';
import { initMenuView, renderMenu } from './ui/menuView';
import { initTitleView, renderTitle } from './ui/titleView';

initRenderer(document.getElementById('cv') as HTMLCanvasElement);

/** 主人公の目の前のマス */
function front(): [number, number] {
  const [dx, dy] = DIRS[hero.dir];
  return [hero.x + dx, hero.y + dy];
}

function enterWarp(w: Warp) {
  playSfx('door');
  startWarp(w);
}

/** タイトルで決定したあと：始まったら場面の曲に切り替え、選べない項目ならぶつかる音 */
function afterTitle(r: TitleResult) {
  if (r === 'refused') {
    playSfx('bump');
    return;
  }
  playSfx('ok');
  if (r === 'started') {
    playSong(scene().def.music);
    showArea(SCENE_NAMES[scene().def.id]);
  }
}

/** A ボタン：タイトル・メニュー・会話の中ならそれを進め、そうでなければ目の前を調べる */
function action() {
  if (warping()) return;
  // メニューを先に見る（タイトルの上に設定を重ねて開いていることがある）
  if (menu) {
    const s = menuActivate();
    if (s) playSfx(s);
    return;
  }
  if (title) {
    afterTitle(titleActivate());
    return;
  }
  if (dlg) {
    if (choosing()) playSfx('ok');
    advanceDialog();
    return;
  }
  if (scriptRunning() || hero.moving) return;
  const w = warpAt(...front());
  if (w) {
    hideHint();
    enterWarp(w);
    return;
  }
  const r = examine(hero);
  if (!r) return;
  hideHint();
  if (r.script) runScript(r.script, r.npc, r.name);
  else openDialog(r.name, r.pages, r.npc);
}

/** X・Esc・MENU ボタン：メニューを開く。開いていれば一つ戻る */
function toggleMenu() {
  if (warping() || dlg || scriptRunning()) return;
  if (menu) {
    menuBack();
    playSfx('cancel');
  } else if (!title) {
    openMenu();
    playSfx('ok');
  }
}

function onDirPress(d: Dir) {
  const delta = d === 'up' ? -1 : d === 'down' ? 1 : 0;
  if (menu) {
    if (menuMove(d)) playSfx('cursor');
  } else if (title) {
    if (delta && titleMove(delta)) playSfx('cursor');
  } else if (dlg && delta) {
    if (moveChoice(delta)) playSfx('cursor');
  }
}

initInput({ onAction: action, onMenu: toggleMenu, onDirPress, onGesture: unlockAudio });
initMenuView(playSfx);
initTitleView(afterTitle);
initChoices((i) => {
  if (!choosing() || !dlg?.choice) return;
  dlg.choice.cursor = i;
  playSfx('ok');
  advanceDialog();
});
onScriptSound(playSfx);

const applySettings = () => setAudio(settings.bgm, settings.se, settings.volume / VOLUME_MAX);
onSettingsChange(applySettings);
applySettings();

let last = 0;
/** 起動してからの秒数（噴水や吹き出しの動きに使う） */
let time = 0;
/** 文字送りの音のため、前のフレームに出ていた文字数 */
let shownChars = 0;

/** 1 文字ずつ出ているときだけ音を鳴らす（一度に全部出たときや、空白では鳴らさない） */
function textSound() {
  if (!dlg) {
    shownChars = 0;
    return;
  }
  const n = dlg.n;
  const ch = dlg.pages[dlg.i][n - 1];
  if (n === shownChars + 1 && ch && ch.trim()) playSfx('text');
  shownChars = n;
}

function loop(ts: number) {
  const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
  last = ts;
  time += dt;

  updateDialog(dt);
  textSound();
  updateScript(dt);
  if (updateWarp(dt)) {
    // 場面を移ったら、曲を切り替え、場所の名前を出し、自動でセーブする
    playSong(scene().def.music);
    showArea(SCENE_NAMES[scene().def.id]);
    saveGame();
  }

  const busy = !!title || !!dlg || !!menu || warping() || scriptRunning();
  if (busy) {
    clearTap();
  } else if (!hero.moving) {
    const d = nextDir();
    if (d) {
      // 入口は先に確かめる（壁抜け中でも扉に入れるように）
      hero.dir = d;
      const w = warpAt(...front());
      if (w) enterWarp(w);
      else if (step(hero, d)) hideHint();
      else playSfx('bump');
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

  draw(time, busy, settings.minimap && !menu && !title);
  renderDialogBox(dlg);
  renderMenu(menu, settings);
  renderTitle(title);
  requestAnimationFrame(loop);
}

/* ---------- 開始（作り直しのときは場面と位置を引き継ぐ） ---------- */
interface Snapshot {
  scene?: unknown;
  x?: number;
  y?: number;
  dir?: Dir;
}

function start(d: Snapshot = {}) {
  const id = isSceneId(d.scene) ? d.scene : START_SCENE;
  const { x, y } = hero;
  enterScene(id, x, y, hero.dir);
  if (Number.isInteger(d.x) && Number.isInteger(d.y) && free(d.x!, d.y!, hero)) place(hero, d.x!, d.y!, hero.dir);
  else if (id !== START_SCENE) enterScene(START_SCENE, x, y, hero.dir);
  if (d.dir && DIRS[d.dir]) hero.dir = d.dir;
  // 作り直しで続きから動かすとき以外は、タイトル画面から
  if (!isSceneId(d.scene)) openTitle();
  playSong(scene().def.music);
  requestAnimationFrame(loop);
}

// 開発中だけ、コンソールから状態をのぞけるようにする（npm run build では消える）
if (import.meta.env.DEV) Object.assign(window, { __game: { hero, scene, progress } });

// デバッグメニュー：開発中は常に、公開版では URL に ?debug を付けたときだけ読み込む
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
  void import('./debug/debugMenu').then((m) => m.initDebugMenu());
}

const hot = window.claude?.hot;
try {
  hot?.snapshot?.(() => ({ scene: scene().def.id, x: hero.x, y: hero.y, dir: hero.dir }));
} catch {
  // 公開先にこの仕組みがなくても動くようにする
}
if (hot?.ready) hot.ready(start);
else start(hot?.data ?? {});
