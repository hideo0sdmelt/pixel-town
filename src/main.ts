/*
 * 起動とゲームループ。各層をつなぐだけで、中身はそれぞれのファイルにある。
 */
import './style.css';
import { setAmbience, syncAmbience } from './audio/ambience';
import { playSong, setAudio, unlockAudio } from './audio/bgm';
import { playSfx } from './audio/sfx';
import { AMBIENCE } from './data/ambience';
import { SCENE_NAMES } from './data/sceneNames';
import { isItemId } from './data/items';
import { HERO, START_SCENE } from './data/scenes';
import type { Warp } from './data/types';
import { advanceDialog, cancelDialog, choosing, dlg, moveChoice, openDialog, updateDialog } from './logic/dialog';
import { DIRS, type Dir } from './logic/dir';
import { updateEffects } from './logic/effects';
import { move } from './logic/entities';
import { examine } from './logic/interact';
import { menu, menuActivate, menuBack, menuMove, onBackToTitle, openMenu } from './logic/menu';
import { progress, resetProgress } from './logic/progress';
import { suspendGame } from './logic/save';
import { onScriptMusic, onScriptSound, runScript, scriptRunning, updateScript } from './logic/script';
import { onSettingsChange, settings, VOLUME_MAX } from './logic/settings';
import { openTitle, title, titleActivate, titleBack, titleMove, type TitleResult } from './logic/title';
import { fireEnter, fireStep } from './logic/triggers';
import { goHome } from './logic/path';
import { startWarp, updateWarp, warping } from './logic/warp';
import { enterScene, hero, isSceneId, scene, solid, step, syncScene, wander, warpAt } from './logic/world';
import { draw, initRenderer } from './render/draw';
import { showArea } from './ui/areaBanner';
import { hideHint, initChoices, initScreenTap, renderDialogBox, type TapMode } from './ui/dialogBox';
import { clearTap, dashing, initInput, nextDir } from './ui/input';
import { initMenuView, renderMenu } from './ui/menuView';
import { initScreenScale } from './ui/screenScale';
import { initTitleView, renderTitle } from './ui/titleView';

initRenderer(document.getElementById('cv') as HTMLCanvasElement);
initScreenScale();

/** 今の場面の曲と環境音に切り替える */
function sceneAudio() {
  playSong(scene().def.music);
  setAmbience(AMBIENCE[scene().def.id] ?? null);
}

/** 最初の操作で音を出せるようにする */
function onGesture() {
  unlockAudio();
  syncAmbience();
}

/** 場面に入ったところで、入ったときのイベントをまだ見ていないか */
let entered = false;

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
  playSfx(r === 'back' ? 'cancel' : 'ok');
  if (r === 'started') {
    entered = true;
    sceneAudio();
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
  const w = warpAt(...front(), hero.dir);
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

/** B ボタン（X・Esc も、まずこれを試す）：開いているものを 1 つ戻る・断る。戻るものがなければ false */
function cancel(): boolean {
  if (warping()) return false;
  if (menu) {
    toggleMenu();
    return true;
  }
  if (title) {
    const back = titleBack();
    if (back) playSfx('cancel');
    return back;
  }
  if (!dlg) return false;
  if (choosing()) playSfx('cancel');
  cancelDialog();
  return true;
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

initInput({ onAction: action, onMenu: toggleMenu, onCancel: cancel, onDirPress, onGesture });
initMenuView(playSfx);
initTitleView(afterTitle);
initChoices((i) => {
  if (!choosing() || !dlg?.choice) return;
  dlg.choice.cursor = i;
  playSfx('ok');
  advanceDialog();
});
/** ゲーム画面を押したとき、A の代わりにしてよい場面か。項目を選ぶ場面では、項目そのものを押してもらう */
function tapMode(): TapMode {
  if (title || menu || choosing()) return null;
  if (dlg) return 'talk';
  return warping() || scriptRunning() ? null : 'field';
}
initScreenTap(tapMode, action);
onScriptSound(playSfx);
// 遊ぶのをやめたとき（ブラウザを閉じる・更新する・裏に回る。スマホでアプリを切り替えたときも）に、中断データを書く。
// タイトルやイベントの最中は書かない（タイトルでは続きがなく、イベントの途中から再開すると話が合わなくなるため）
function suspendIfPlaying() {
  if (!title && !scriptRunning()) suspendGame();
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspendIfPlaying();
});
addEventListener('pagehide', suspendIfPlaying);

// メニューからタイトルへ戻ったら、タイトルの曲だけにする（環境音は止める）
onBackToTitle(() => {
  playSong('title');
  setAmbience(null);
});
onScriptMusic((cue) => playSong(cue === 'none' ? null : cue === 'scene' ? scene().def.music : cue));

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
  updateEffects(dt);
  updateScript(dt);
  if (updateWarp(dt)) {
    // 場面を移ったら、曲を切り替え、場所の名前を出す（セーブはしない。セーブはメニューで押したときだけ）
    sceneAudio();
    showArea(SCENE_NAMES[scene().def.id]);
    entered = true;
  }
  syncScene(scene());

  const isBusy = () => !!title || !!dlg || !!menu || warping() || scriptRunning();
  if (entered && !isBusy()) {
    entered = false;
    fireEnter();
  }
  const busy = isBusy();
  if (busy) {
    clearTap();
  } else if (!hero.moving) {
    const d = nextDir();
    if (d) {
      // 入口は先に確かめる（壁抜け中でも扉に入れるように）
      hero.dir = d;
      const w = warpAt(...front(), hero.dir);
      if (w) enterWarp(w);
      else if (step(hero, d)) hideHint();
      else playSfx('bump');
    }
  }
  // 「いつもダッシュ」のときは、B や Shift を押している間だけ歩く
  hero.dash = !scriptRunning() && dashing() !== settings.autoDash;

  // メニューを開いている間は時間を止める
  if (!menu) {
    for (const e of scene().ents) {
      if (e.goingHome) goHome(e);
      else if (!e.hero) wander(e, dt);
      const walking = e.moving;
      move(e, dt);
      if (e.hero && walking && !e.moving && !scriptRunning()) fireStep();
    }
  }

  draw(time, busy, settings.minimap && !menu && !title);
  renderDialogBox(dlg);
  renderMenu(menu, settings);
  renderTitle(title);
  requestAnimationFrame(loop);
}

/* ---------- 開始 ---------- */

/**
 * 開発中、ファイルを保存してページが読み込み直されたときに引き継ぐ状態。
 * 読み込み直す直前に sessionStorage へ書き、起動したら読んで消す（公開版では使わない）
 */
const DEV_SNAPSHOT = 'pixel-town:dev-snapshot';

interface Snapshot {
  scene: unknown;
  x: number;
  y: number;
  dir: Dir;
  flags: string[];
  items: unknown[];
}

function takeSnapshot(): Snapshot | null {
  if (!import.meta.env.DEV) return null;
  try {
    const raw = sessionStorage.getItem(DEV_SNAPSHOT);
    sessionStorage.removeItem(DEV_SNAPSHOT);
    return raw ? (JSON.parse(raw) as Snapshot) : null;
  } catch {
    return null;
  }
}

/** 引き継いだ状態から続ける。使えなければ false */
function resume(d: Snapshot | null): boolean {
  if (!d || !isSceneId(d.scene) || !Number.isInteger(d.x) || !Number.isInteger(d.y)) return false;
  resetProgress(
    (d.flags ?? []).filter((f) => typeof f === 'string'),
    (d.items ?? []).filter(isItemId),
  );
  enterScene(d.scene, d.x, d.y, DIRS[d.dir] ? d.dir : 'down');
  // 地図を書き換えて入れない場所になっていたら、始まりの場所へ
  if (solid(d.x, d.y)) enterScene(START_SCENE, HERO.x, HERO.y, HERO.dir ?? 'down');
  return true;
}

function start() {
  // ふだんはタイトル画面から。開発中に読み込み直したときだけ、その場から続ける
  // タイトルではタイトルの曲だけ（環境音はなし）。始めたら afterTitle で場面の曲と環境音に切り替わる
  if (resume(takeSnapshot())) {
    entered = true;
    sceneAudio();
  } else {
    openTitle();
    playSong('title');
    setAmbience(null);
  }
  requestAnimationFrame(loop);
}

// 開発中だけ、コンソールから状態をのぞけるようにする（npm run build では消える）
if (import.meta.env.DEV) Object.assign(window, { __game: { hero, scene, progress } });

// デバッグメニュー：開発中は常に、公開版では URL に ?debug を付けたときだけ読み込む
if (import.meta.env.DEV || new URLSearchParams(location.search).has('debug')) {
  void import('./debug/debugMenu').then((m) => m.initDebugMenu());
}

// 開発中、ファイルの保存でページが読み込み直される直前に、今の状態を書いておく
import.meta.hot?.on('vite:beforeFullReload', () => {
  if (title) return;
  const d: Snapshot = {
    scene: scene().def.id,
    x: hero.x,
    y: hero.y,
    dir: hero.dir,
    flags: [...progress.flags],
    items: [...progress.items],
  };
  sessionStorage.setItem(DEV_SNAPSHOT, JSON.stringify(d));
});

start();
