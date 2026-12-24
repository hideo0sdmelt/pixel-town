/*
 * 開発者用のデバッグメニュー。F1 か画面右下の DEBUG ボタンで開く。
 * ワープ・フラグ・持ち物・便利スイッチの 4 ページ。
 *
 * main.ts から、開発中（npm run dev）か、URL に ?debug を付けたときだけ読み込まれる。
 * ゲーム本体はこのファイルを知らないので、丸ごと消しても動く。
 */
import './debug.css';
import { setAmbience } from '../audio/ambience';
import { playSong } from '../audio/bgm';
import { AMBIENCE } from '../data/ambience';
import { ITEMS } from '../data/items';
import { SCENE_NAMES } from '../data/sceneNames';
import { SCENES } from '../data/scenes';
import type { Check, ItemId, SceneId, Step } from '../data/types';
import { cheats } from '../logic/cheats';
import { dlg } from '../logic/dialog';
import { menu } from '../logic/menu';
import { giveItem, hasFlag, hasItem, progress, resetProgress, setFlag, takeItem, talkedFlag } from '../logic/progress';
import { deleteSave } from '../logic/save';
import { scriptRunning } from '../logic/script';
import { title } from '../logic/title';
import { warping } from '../logic/warp';
import { enterScene, hero, scene, sceneById, solidIn } from '../logic/world';
import { mapImage } from '../render/minimap';

/** ワープ地図の 1 マスの大きさ（ピクセル） */
const MAP_PX = 8;

const DIR_LABELS = { up: '上', down: '下', left: '左', right: '右' } as const;

type Page = 'warp' | 'flags' | 'items' | 'tools';
const PAGES: [Page, string][] = [
  ['warp', 'ワープ'],
  ['flags', 'フラグ'],
  ['items', '持ち物'],
  ['tools', '便利'],
];

let panel: HTMLElement;
let body: HTMLElement;
let status: HTMLElement;
let note: HTMLElement;
let page: Page = 'warp';
/** 開いている間、今のページの表示を最新にする */
let refresh: () => void = () => {};
let timer = 0;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};

function say(msg: string) {
  note.textContent = msg;
}

/* ---------- フラグを、イベントのデータから集める ---------- */

function checkFlags(c: Check | undefined, out: Set<string>) {
  if (c?.flag) out.add(c.flag);
  if (c?.not) out.add(c.not);
}

function stepFlags(steps: Step[], out: Set<string>) {
  for (const s of steps) {
    if ('set' in s) out.add(s.set);
    if ('ask' in s) {
      stepFlags(s.yes, out);
      stepFlags(s.no, out);
    }
    if ('if' in s) {
      checkFlags(s.if, out);
      stepFlags(s.then, out);
      stepFlags(s.else ?? [], out);
    }
  }
}

/** イベント・落ちている物で使っているフラグと、「話した」フラグの一覧 */
function knownFlags() {
  const story = new Set<string>();
  const talked: [string, string][] = [];
  for (const def of Object.values(SCENES)) {
    for (const p of def.pickups ?? []) story.add(p.flag);
    def.npcs.forEach((n, i) => {
      for (const ev of n.events ?? []) {
        checkFlags(ev.if, story);
        stepFlags(ev.steps, story);
      }
      const id = `${def.id}:${i}`;
      talked.push([talkedFlag(id), `${n.name ?? n.look.kind}（${id}）`]);
    });
  }
  return { story: [...story].sort(), talked };
}

/* ---------- ページ ---------- */

/** チェックボックス 1 行。get で今の状態を読み、set で切り替える */
function toggleRow(label: string, get: () => boolean, set: (on: boolean) => void, sub?: string) {
  const row = el('label', 'dbg-row');
  const box = el('input');
  box.type = 'checkbox';
  box.checked = get();
  box.addEventListener('change', () => set(box.checked));
  row.append(box, el('span', '', label));
  if (sub) row.append(el('small', '', sub));
  return { row, update: () => (box.checked = get()) };
}

function button(label: string, onClick: () => void) {
  const b = el('button', 'dbg-btn', label);
  b.addEventListener('click', onClick);
  return b;
}

/** 会話やメニュー、場面の切り替えの最中か */
const busy = () => !!title || !!dlg || !!menu || warping() || scriptRunning();

/** そのマスへ行けるか（壁抜け中はどこでも） */
function canStand(id: SceneId, x: number, y: number) {
  if (cheats.noclip) return true;
  const s = sceneById(id);
  if (solidIn(s, x, y)) return false;
  return !s.ents.some((e) => !e.hero && e.x === x && e.y === y);
}

function warpTo(id: SceneId, x: number, y: number) {
  if (busy()) return say('タイトル・会話・メニューの最中はワープできません。');
  if (!canStand(id, x, y)) return say(`${x},${y} は通れないマスです。「便利」で壁抜けをオンにすると行けます。`);
  const changed = scene().def.id !== id;
  enterScene(id, x, y, hero.dir);
  if (changed) {
    playSong(sceneById(id).def.music);
    setAmbience(AMBIENCE[id] ?? null);
  }
  say(`${SCENE_NAMES[id]} の ${x},${y} へワープしました。`);
}

function warpPage() {
  let shown: SceneId = scene().def.id;
  const tabs = el('div', 'dbg-tabs dbg-sub');
  const cv = el('canvas', 'dbg-map');
  const g = cv.getContext('2d')!;
  const tip = el('p', 'dbg-tip', 'マスをクリックすると、そこへワープします。');

  const sceneButtons = (Object.keys(SCENES) as SceneId[]).map((id) => {
    const b = button(SCENE_NAMES[id], () => {
      shown = id;
      draw();
    });
    tabs.append(b);
    return [id, b] as const;
  });

  function draw() {
    for (const [id, b] of sceneButtons) b.classList.toggle('on', id === shown);
    const s = sceneById(shown);
    const img = mapImage(s, MAP_PX);
    cv.width = img.width;
    cv.height = img.height;
    g.drawImage(img, 0, 0);
    const dot = (x: number, y: number, c: string, inset = 2) => {
      g.fillStyle = c;
      g.fillRect(x * MAP_PX + inset, y * MAP_PX + inset, MAP_PX - inset * 2, MAP_PX - inset * 2);
    };
    for (const p of s.def.pickups ?? []) if (!hasFlag(p.flag)) dot(p.x, p.y, '#ffcd75');
    for (const e of s.ents) if (!e.hero) dot(e.x, e.y, '#f4f4f4');
    if (scene().def.id === shown) {
      g.fillStyle = '#1a1c2c';
      g.fillRect(hero.x * MAP_PX, hero.y * MAP_PX, MAP_PX, MAP_PX);
      dot(hero.x, hero.y, '#e83b3b', 1);
    }
  }

  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * cv.width / MAP_PX);
    const y = Math.floor(((e.clientY - r.top) / r.height) * cv.height / MAP_PX);
    warpTo(shown, x, y);
    draw();
  });

  body.append(tabs, cv, tip, el('p', 'dbg-tip', '赤：主人公　白：町の人　金：落ちている物　黄：入口'));
  draw();
  return draw;
}

function flagsPage() {
  const { story, talked } = knownFlags();
  const rows: (() => void)[] = [];
  const flagRow = (f: string, label = f) => {
    const t = toggleRow(label, () => hasFlag(f), (on) => (on ? setFlag(f) : progress.flags.delete(f)));
    rows.push(t.update);
    return t.row;
  };

  body.append(el('h3', '', 'イベント'));
  for (const f of story) body.append(flagRow(f));
  body.append(el('h3', '', '話した人'));
  for (const [f, label] of talked) body.append(flagRow(f, label));

  // データにないフラグ（古いセーブの名残など）も出す
  const known = new Set([...story, ...talked.map(([f]) => f)]);
  const others = el('div');
  body.append(others);
  let othersKey = '';
  const updateOthers = () => {
    const extra = [...progress.flags].filter((f) => !known.has(f)).sort();
    if (extra.join() === othersKey) return;
    othersKey = extra.join();
    others.replaceChildren();
    if (extra.length) others.append(el('h3', '', 'その他（データにないフラグ）'), ...extra.map((f) => flagRow(f)));
  };
  updateOthers();
  return () => {
    rows.forEach((u) => u());
    updateOthers();
  };
}

function itemsPage() {
  const ids = Object.keys(ITEMS) as ItemId[];
  const rows = ids.map((i) => toggleRow(ITEMS[i].name, () => hasItem(i), (on) => (on ? giveItem(i) : takeItem(i)), ITEMS[i].desc));
  const bar = el('div', 'dbg-bar');
  bar.append(
    button('全部持つ', () => ids.forEach(giveItem)),
    button('全部捨てる', () => ids.forEach(takeItem)),
  );
  body.append(bar, ...rows.map((r) => r.row));
  return () => rows.forEach((r) => r.update());
}

function toolsPage() {
  const rows = [
    toggleRow('壁抜け', () => cheats.noclip, (on) => (cheats.noclip = on), '壁や人をすり抜けて歩ける'),
    toggleRow('速く歩く', () => cheats.fast, (on) => (cheats.fast = on), '歩く速さが 3 倍'),
    toggleRow('マス目と座標', () => cheats.grid, (on) => (cheats.grid = on), '画面にマス目と、左下に今の座標を出す'),
  ];
  const bar = el('div', 'dbg-bar');
  bar.append(
    button('進行をリセット', () => {
      resetProgress();
      say('フラグと持ち物を全部消しました（場所はそのまま）。');
    }),
    button('セーブを消す', () => {
      deleteSave();
      say('セーブを消しました。');
    }),
  );
  body.append(...rows.map((r) => r.row), el('h3', '', 'やり直し'), bar);
  return () => rows.forEach((r) => r.update());
}

const PAGE_BUILDERS: Record<Page, () => () => void> = { warp: warpPage, flags: flagsPage, items: itemsPage, tools: toolsPage };

function showPage(p: Page) {
  page = p;
  for (const b of panel.querySelectorAll<HTMLButtonElement>('.dbg-main button')) b.classList.toggle('on', b.dataset.page === p);
  body.replaceChildren();
  say('');
  refresh = PAGE_BUILDERS[p]();
}

function updateStatus() {
  const s = scene().def.id;
  status.textContent = `${SCENE_NAMES[s]} ${hero.x},${hero.y} ${DIR_LABELS[hero.dir]}向き ／ フラグ ${progress.flags.size} ／ 持ち物 ${progress.items.length}`;
}

const isOpen = () => panel.hidden === false;

function setOpen(open: boolean) {
  panel.hidden = !open;
  clearInterval(timer);
  if (!open) return;
  showPage(page);
  updateStatus();
  timer = window.setInterval(() => {
    updateStatus();
    refresh();
  }, 250);
}

export function initDebugMenu() {
  panel = el('aside', 'dbg');
  panel.hidden = true;
  panel.setAttribute('aria-label', 'デバッグメニュー');

  const head = el('div', 'dbg-head');
  head.append(el('strong', '', 'DEBUG'), button('×', () => setOpen(false)));
  status = el('p', 'dbg-status');
  const tabs = el('div', 'dbg-tabs dbg-main');
  for (const [p, label] of PAGES) {
    const b = button(label, () => showPage(p));
    b.dataset.page = p;
    tabs.append(b);
  }
  note = el('p', 'dbg-note');
  body = el('div', 'dbg-body');
  panel.append(head, status, tabs, note, body);

  const opener = button('DEBUG', () => setOpen(!isOpen()));
  opener.className = 'dbg-open';

  document.body.append(panel, opener);

  // 押したボタンやチェックボックスに入力の的が残ると、Space や Enter でゲーム側も同時に動いてしまうので外す
  for (const el of [panel, opener]) {
    el.addEventListener('click', (e) => {
      if (e.target instanceof HTMLElement && e.target.matches('input, button')) e.target.blur();
    });
  }

  addEventListener('keydown', (e) => {
    if (e.key !== 'F1') return;
    e.preventDefault();
    setOpen(!isOpen());
  });
}
