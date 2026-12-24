/*
 * 処理の層のテスト。地図の細かい位置には頼らず、データから探して確かめる。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { freshGame, memoryStorage, npcNamed, standFacing, talk, type Game } from './helpers';

let g: Game;

beforeEach(async () => {
  vi.stubGlobal('localStorage', memoryStorage());
  g = await freshGame();
  g.save.newGame();
});

describe('進行の記録', () => {
  it('条件は、書いたものが全部当てはまるときだけ true', () => {
    const { progress: p } = g;
    expect(p.check()).toBe(true);
    expect(p.check({ flag: 'a' })).toBe(false);
    p.setFlag('a');
    expect(p.check({ flag: 'a' })).toBe(true);
    expect(p.check({ flag: 'a', not: 'b' })).toBe(true);
    p.setFlag('b');
    expect(p.check({ flag: 'a', not: 'b' })).toBe(false);
    expect(p.check({ has: 'brooch' })).toBe(false);
    p.giveItem('brooch');
    expect(p.check({ has: 'brooch', lacks: 'brooch' })).toBe(false);
  });

  it('同じ物は 2 つ持たない。渡すと消える', () => {
    const { progress: p } = g;
    p.giveItem('brooch');
    p.giveItem('brooch');
    expect(p.progress.items).toEqual(['brooch']);
    p.takeItem('brooch');
    expect(p.progress.items).toEqual([]);
  });
});

describe('通れるかの判定と歩く', () => {
  /** 建物の壁（通れない段）は下から 3 段。それより上（屋根の奥）は、裏に回り込めるように通れる */
  const WALL_ROWS = 3;

  it('建物は下の 3 段だけが壁で、その上の段は通れる', () => {
    for (const b of g.world.scene().def.buildings!) {
      const wallTop = b.y + b.h - WALL_ROWS;
      for (let y = b.y; y < wallTop; y++) expect(g.world.solid(b.x, y), `建物 @${b.x},${b.y} の ${y} 段`).toBe(false);
      for (let y = wallTop; y < b.y + b.h; y++) expect(g.world.solid(b.x, y), `建物 @${b.x},${b.y} の ${y} 段`).toBe(true);
    }
  });

  it('壁抜けのスイッチを入れると壁を歩けるが、地図の外には出ない', () => {
    const b = g.world.scene().def.buildings![0];
    const wallTop = b.y + b.h - WALL_ROWS;
    g.world.enterScene('town', b.x, wallTop - 1, 'down');
    expect(g.world.step(g.world.hero, 'down')).toBe(false);
    g.cheats.cheats.noclip = true;
    expect(g.world.step(g.world.hero, 'down')).toBe(true);
    g.world.enterScene('town', 0, 0, 'up');
    expect(g.world.step(g.world.hero, 'up')).toBe(false);
  });

  it('人のいるマスには歩けない', () => {
    const n = g.world.scene().ents.find((e) => !e.hero)!;
    const d = standFacing(g, n.x, n.y);
    expect(g.world.step(g.world.hero, d)).toBe(false);
  });
});

describe('調べる', () => {
  it('看板を調べると、その看板の文字が出る', () => {
    const [key, text] = Object.entries(g.world.scene().def.signs!)[0];
    const [x, y] = key.split(',').map(Number);
    standFacing(g, x, y);
    expect(talk(g)).toEqual(text);
  });

  it('建物の壁そのものは調べられず、扉は調べられる', () => {
    const b = g.world.scene().def.buildings!.find((x) => x.msg)!;
    const bottom = b.y + b.h - 1;
    g.world.enterScene('town', b.door, bottom + 1, 'up');
    expect(talk(g)).toEqual(b.msg);
    // 壁の端（窓のない角）
    g.world.enterScene('town', b.x - 1, bottom, 'right');
    expect(g.interact.examine(g.world.hero)).toBeNull();
  });

  it('ふつうのセリフは、話しかけるたびに順に変わる', () => {
    const n = g.world.scene().ents.find((e) => !e.hero && !e.events.length && e.lines.length >= 2 && !e.r)!;
    standFacing(g, n.x, n.y);
    expect(talk(g)).toEqual(n.lines[0]);
    expect(talk(g)).toEqual(n.lines[1]);
  });

  it('話しかけると「話した」が記録され、初対面だけのイベントは 1 回目にだけ動く', () => {
    const n = g.world.scene().ents.find((e) => !e.hero && !e.events.length && !e.r)!;
    n.events = [{ if: { not: g.progress.talkedFlag(n.id) }, steps: [{ say: ['はじめまして'] }] }];
    standFacing(g, n.x, n.y);
    expect(talk(g)).toEqual(['はじめまして']);
    expect(g.progress.hasFlag(g.progress.talkedFlag(n.id))).toBe(true);
    expect(talk(g)).toEqual(n.lines[0]);
  });
});

describe('イベント', () => {
  it('ブローチ：話を聞く → 拾う → 渡すとお礼を言われる', () => {
    const girl = npcNamed(g, '宿屋の娘');
    standFacing(g, girl.x, girl.y);
    talk(g);
    expect(g.progress.hasFlag('heard_brooch')).toBe(true);

    const pk = g.world.scene().def.pickups![0];
    standFacing(g, pk.x, pk.y);
    expect(talk(g)).toEqual(['ブローチを拾った！']);
    expect(g.progress.hasItem('brooch')).toBe(true);
    // 拾ったあとは、そのマスを通れる
    expect(g.world.solid(pk.x, pk.y)).toBe(false);

    standFacing(g, girl.x, girl.y);
    const pages = talk(g);
    expect(pages[0]).toContain('ブローチ');
    expect(g.progress.hasItem('brooch')).toBe(false);
    expect(g.progress.hasFlag('brooch_returned')).toBe(true);
  });

  it('「はい・いいえ」は答えで分かれ、2 回目からは聞かれない', () => {
    const girl = npcNamed(g, '女の子');
    girl.r = 0;
    standFacing(g, girl.x, girl.y);
    talk(g, [1]);
    expect(g.progress.hasFlag('likes_cat')).toBe(false);
    expect(g.progress.hasFlag('asked_cat')).toBe(true);
    expect(talk(g)).toEqual(girl.lines[0]);
  });

  it('if・give・take・turn がその通りに動く', () => {
    const n = g.world.scene().ents.find((e) => !e.hero)!;
    g.script.runScript(
      [
        { give: 'brooch' },
        { if: { has: 'brooch' }, then: [{ set: 'had' }], else: [{ set: 'not_had' }] },
        { take: 'brooch' },
        { turn: ['left', 'up'] },
      ],
      n,
    );
    for (let i = 0; i < 20 && g.script.scriptRunning(); i++) g.script.updateScript(0.2);
    expect(g.progress.hasFlag('had')).toBe(true);
    expect(g.progress.hasFlag('not_had')).toBe(false);
    expect(g.progress.hasItem('brooch')).toBe(false);
    expect(n.dir).toBe('up');
    expect(n.talking).toBe(false);
  });
});

describe('セーブとロード', () => {
  it('場所・向き・フラグ・持ち物が戻る', () => {
    g.world.enterScene('inn', 6, 8, 'left');
    g.progress.setFlag('x');
    g.progress.giveItem('brooch');
    expect(g.save.saveGame()).toBe(true);
    expect(g.save.savedScene()).toBe('inn');

    g.save.newGame();
    expect(g.progress.progress.flags.size).toBe(0);
    expect(g.save.loadGame()).toBe(true);
    const h = g.world.hero;
    expect([g.world.scene().def.id, h.x, h.y, h.dir]).toEqual(['inn', 6, 8, 'left']);
    expect(g.progress.hasFlag('x')).toBe(true);
    expect(g.progress.hasItem('brooch')).toBe(true);
  });

  it('壊れたセーブは無いものとして扱う', () => {
    localStorage.setItem('pixel-town:save', '{壊れた');
    expect(g.save.hasSave()).toBe(false);
    expect(g.save.loadGame()).toBe(false);
  });

  it('セーブした場所が通れなくなっていたら、始まりの場所から', () => {
    const b = g.world.scene().def.buildings![0];
    localStorage.setItem('pixel-town:save', JSON.stringify({ v: 1, scene: 'town', x: b.x, y: b.y + b.h - 1, dir: 'up', flags: [], items: [] }));
    g.save.loadGame();
    expect(g.world.solid(g.world.hero.x, g.world.hero.y)).toBe(false);
  });
});

describe('タイトルとメニュー', () => {
  it('セーブがないと「つづきから」は断られ、説明が出る', () => {
    g.title.openTitle();
    const t = () => g.title.title!;
    expect(t().canContinue).toBe(false);
    expect(g.title.titleMove(1)).toBe(true);
    expect(g.title.titleActivate()).toBe('refused');
    expect(t().note).not.toBe('');
    g.title.titleMove(-1);
    expect(t().note).toBe('');
    expect(g.title.titleActivate()).toBe('started');
    expect(g.title.title).toBeNull();
  });

  it('タイトルの「せってい」は設定だけを開き、もどるとタイトルに戻る', () => {
    g.title.openTitle();
    expect(g.title.titleSelect(2)).toBe('settings');
    expect(g.menu.menu?.page).toBe('settings');
    g.menu.menuBack();
    expect(g.menu.menu).toBeNull();
    expect(g.title.title).not.toBeNull();
  });

  it('メニューの下のページから戻ると、いちばん上のその項目に戻る', () => {
    g.menu.openMenu();
    const rows = g.menu.menuRows('top');
    const i = rows.findIndex((r) => r.kind === 'page' && r.page === 'settings');
    g.menu.menuSelect(i);
    expect(g.menu.menu?.page).toBe('settings');
    g.menu.menuBack();
    expect(g.menu.menu).toEqual({ page: 'top', cursor: i });
  });
});
