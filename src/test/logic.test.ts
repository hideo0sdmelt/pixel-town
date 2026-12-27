/*
 * 処理の層のテスト。地図の細かい位置には頼らず、データから探して確かめる。
 */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SCENE_NAMES } from '../data/sceneNames';
import { freshGame, memoryStorage, npcNamed, play, standFacing, talk, walkHome, type Game } from './helpers';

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

  it('B は、選択肢なら「いいえ」で決め、ふつうの会話なら先へ進める', () => {
    g.script.runScript([{ ask: ['1', '2'], yes: [{ set: 'yes' }], no: [{ set: 'no' }] }], null);
    g.script.updateScript(0.1);
    for (let i = 0; i < 20 && g.dialog.dlg; i++) {
      g.dialog.dlg.n = 1;
      g.dialog.cancelDialog();
    }
    g.script.updateScript(0.1);
    expect([g.progress.hasFlag('yes'), g.progress.hasFlag('no')]).toEqual([false, true]);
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

/** 地図から記号を探す */
function tile(c: string): [number, number] {
  const map = g.world.scene().map;
  const y = map.findIndex((r) => r.includes(c));
  if (y < 0) throw new Error(`${c} がない`);
  return [map[y].indexOf(c), y];
}

describe('条件で変わる町', () => {
  it('風見鶏の家：入ると話しかけられ、鍵で扉が開き、ねこが居間へ移る', () => {
    const { world, progress, triggers } = g;
    const town = world.scene().def.warps.find((w) => w.to === 'vaneHouse1f')!;
    world.enterScene('vaneHouse1f', town.tx, town.ty, town.dir);
    expect(triggers.fireEnter()).toBe(true);
    const madam = world.scene().ents.find((e) => e.key === 'madam')!;
    expect(play(g).length).toBeGreaterThan(1);
    // 話し終わった時点でイベントは終わり、そのあと自分で戻る
    expect(madam.goingHome).toBe(true);
    expect(walkHome(g, madam)).toEqual([madam.home.x, madam.home.y, madam.home.dir]);
    expect(triggers.fireEnter()).toBe(false);

    // 鍵がないと開かない
    const [dx, dy] = tile('d');
    standFacing(g, dx, dy);
    talk(g);
    expect(world.solid(dx, dy)).toBe(true);

    world.enterScene('vaneHouse2f', 4, 4, 'down');
    const pk = world.scene().def.pickups![0];
    standFacing(g, pk.x, pk.y);
    talk(g);
    expect(progress.hasItem('storeroomKey')).toBe(true);

    world.enterScene('vaneHouse1f', town.tx, town.ty, town.dir);
    standFacing(g, dx, dy);
    const rev = world.scene().rev;
    talk(g);
    expect(world.solid(dx, dy)).toBe(false);
    expect(world.scene().rev).toBeGreaterThan(rev);
    expect(progress.hasItem('storeroomKey')).toBe(false);

    const keys = () => world.scene().ents.map((e) => e.key);
    expect(keys()).toContain('storeCat');
    expect(keys()).not.toContain('cat');
    world.enterScene('vaneHouse1f', dx + 1, dy, 'right');
    expect(triggers.fireStep()).toBe(true);
    play(g);
    expect(keys()).toContain('cat');
    expect(keys()).not.toContain('storeCat');
    expect(triggers.fireStep()).toBe(false);

    // セーブして読み込んでも、扉は開いたまま
    g.save.saveGame();
    g.save.newGame();
    expect(world.solidIn(world.sceneById('vaneHouse1f'), dx, dy)).toBe(false);
    world.enterScene('vaneHouse1f', town.tx, town.ty, town.dir);
    expect(world.solid(dx, dy)).toBe(true);
    g.save.loadGame();
    expect(world.solid(dx, dy)).toBe(false);
  });

  it('洞窟のレバー：倒すと奥の壁画まで歩いて行ける', async () => {
    const { world } = g;
    const { firstStep } = await import('../logic/path');
    const exit = Object.values((await import('../data/scenes')).SCENES).flatMap((d) => d.warps).find((w) => w.to === 'cave')!;
    world.enterScene('cave', exit.tx, exit.ty, exit.dir);
    standFacing(g, ...tile('L'));
    talk(g, [1]);
    expect(() => tile('a')).toThrow();
    talk(g, [0]);
    const [ax, ay] = tile('a');
    expect(firstStep(world.hero, (x, y) => x === ax && y === ay + 1)).not.toBeNull();
  });

  it('洞窟のレバー：男は通り道をあけてレバーの隣へ移り、セリフも変わる。はじめからにすると戻る', async () => {
    const { world, save } = g;
    const { firstStep } = await import('../logic/path');
    world.enterScene('cave', 6, 8, 'up');
    const digger = world.scene().ents.find((e) => e.key === 'digger')!;
    const before = [digger.x, digger.y, digger.dir];
    const lines = digger.lines;
    const [lx, ly] = tile('L');
    for (const d of ['up', 'left'] as const) {
      // レバーの下からでも右（男の行き先）からでも倒せる
      const [x, y] = d === 'up' ? [lx, ly + 1] : [lx + 1, ly];
      world.enterScene('cave', x, y, d);
      talk(g, [0]);
      g.entities.place(world.hero, 6, 7, 'up');
      expect(walkHome(g, digger)).toEqual([lx + 1, ly, 'left']);
      expect(digger.lines).not.toBe(lines);
      // 話しても、初対面のあいさつは出ない
      world.enterScene('cave', lx + 2, ly, 'left');
      expect(digger.lines).toContainEqual(talk(g));

      // 男がいても、歩けるマスのどこからでも出口の前まで行ける（閉じ込められない）
      for (let y = 0; y < world.scene().H; y++)
        for (let x = 0; x < world.scene().W; x++) {
          if (!world.free(x, y, world.hero)) continue;
          g.entities.place(world.hero, x, y, 'up');
          expect(firstStep(world.hero, (gx, gy) => gx === 6 && gy === 8), `${x},${y}`).not.toBeNull();
        }

      // 読み込んでも同じ場所にいて、はじめからにすると最初の場所に戻る
      world.enterScene('cave', 6, 8, 'up');
      save.saveGame();
      save.newGame();
      world.enterScene('cave', 6, 8, 'up');
      expect([digger.x, digger.y, digger.dir]).toEqual(before);
      expect(digger.lines).toBe(lines);
      save.loadGame();
      expect([digger.x, digger.y, digger.dir]).toEqual([lx + 1, ly, 'left']);
      save.newGame();
    }
  });

  it('宿屋の地図：調べると行商人が隣まで来て話し、元の場所に戻る', () => {
    const { world } = g;
    world.enterScene('inn', 6, 8, 'up');
    standFacing(g, ...tile('F'));
    const p = world.scene().ents.find((e) => e.key === 'peddler')!;
    const r = g.interact.examine(world.hero)!;
    g.script.runScript(r.script!, null);
    let near = false;
    for (let i = 0; i < 500 && g.script.scriptRunning(); i++) {
      for (const e of world.scene().ents) g.entities.move(e, 0.05);
      g.script.updateScript(0.05);
      if (Math.abs(p.x - world.hero.x) + Math.abs(p.y - world.hero.y) === 1) near = true;
      if (g.dialog.dlg) g.dialog.closeDialog();
    }
    expect(near).toBe(true);
    expect(g.script.scriptRunning()).toBe(false);
    expect(p.goingHome).toBe(true);
    // 途中で話しかけられたら止まる
    p.talking = true;
    g.path.goHome(p);
    expect(p.moving).toBe(false);
    p.talking = false;
    expect(walkHome(g, p)).toEqual([p.home.x, p.home.y, p.home.dir]);
  });

  it('speed を付けると早く着き、着いたらふつうの速さに戻る', () => {
    g.world.enterScene('inn', 7, 2, 'up');
    const p = g.world.scene().ents.find((e) => e.key === 'peddler')!;
    const time = (speed?: number) => {
      g.entities.place(p, p.home.x, p.home.y, 'left');
      g.script.runScript([{ goto: 'hero', speed, who: 'peddler' }], null);
      let n = 0;
      for (; n < 1000 && g.script.scriptRunning(); n++) {
        g.script.updateScript(1 / 60);
        g.entities.move(p, 1 / 60);
      }
      expect(p.rush).toBe(1);
      return n;
    };
    const normal = time();
    expect(time(2)).toBeLessThan(normal * 0.65);
  });

  it('戻る途中で場面を出て入り直すと、元の場所にいる', () => {
    g.world.enterScene('inn', 6, 8, 'up');
    const p = g.world.scene().ents.find((e) => e.key === 'peddler')!;
    g.entities.place(p, 8, 2, 'left');
    p.goingHome = true;
    g.world.enterScene('town', 5, 12, 'down');
    g.world.enterScene('inn', 6, 8, 'up');
    expect([p.x, p.y, p.dir, p.goingHome]).toEqual([p.home.x, p.home.y, p.home.dir, false]);
  });

  it('男の子：へんしんすると見た目と速さが変わり、もとに戻せる', () => {
    const boy = npcNamed(g, '男の子');
    standFacing(g, boy.x, boy.y);
    const { look, spd } = boy;
    talk(g, [0]);
    expect(boy.look).not.toBe(look);
    expect(boy.spd).toBeGreaterThan(spd);
    expect(g.effects.fx.cover).toBe(0);
    talk(g, [0]);
    expect(boy.look).toBe(look);
    expect(boy.spd).toBe(spd);
  });

  it('男の子：断ると次はふつうの話をして、その次にまた聞いてくる', () => {
    const boy = npcNamed(g, '男の子');
    standFacing(g, boy.x, boy.y);
    const { look } = boy;
    // 選択肢が出たか（answers の答えが使われたか）で、聞いてきたかを見る
    const asked = (answer: number) => {
      const answers = [answer];
      talk(g, answers);
      return !answers.length;
    };
    expect([asked(1), asked(1), asked(1), asked(1)]).toEqual([true, false, true, false]);
    expect(asked(0)).toBe(true);
    expect(boy.look).not.toBe(look);
    expect([asked(1), asked(1)]).toEqual([true, false]);
    expect(boy.look).not.toBe(look);
    expect(asked(0)).toBe(true);
    expect(boy.look).toBe(look);
    // 元の服に戻したあとは、もう聞かない
    expect([asked(1), asked(1)]).toEqual([false, false]);
  });

  it('現れる場所に主人公がいたら、どくまで現れない', () => {
    const { world, progress } = g;
    world.enterScene('vaneHouse1f', 5, 7, 'up');
    const cat = world.scene().npcs.find((e) => e.key === 'cat')!;
    world.enterScene('vaneHouse1f', cat.home.x, cat.home.y, 'up');
    progress.setFlag('cat_out');
    world.syncScene(world.scene());
    expect(world.scene().ents).not.toContain(cat);
    world.enterScene('vaneHouse1f', 5, 7, 'up');
    expect(world.scene().ents).toContain(cat);
  });
});

describe('演出', () => {
  it('イベントの中で場面を移り、続きが進む。覆いと色は終わると戻る', () => {
    g.script.runScript([{ fade: 'out' }, { tint: 'red' }, { warp: 'inn', tx: 6, ty: 8, dir: 'up' }, { set: 'moved' }, { walk: ['up'], who: 'hero' }], null);
    play(g);
    for (let i = 0; i < 10; i++) g.effects.updateEffects(0.2);
    expect(g.world.scene().def.id).toBe('inn');
    expect(g.world.hero.y).toBe(7);
    expect(g.progress.hasFlag('moved')).toBe(true);
    expect([g.effects.fx.cover, g.effects.fx.tint]).toEqual([0, null]);
  });

  it('曲を変えたイベントが終わると、場面の曲に戻す', () => {
    const cues: string[] = [];
    g.script.onScriptMusic((c) => cues.push(c));
    g.script.runScript([{ music: 'none' }], null);
    play(g);
    expect(cues).toEqual(['none', 'scene']);
  });
});

describe('セーブとロード', () => {
  it('場所・向き・フラグ・持ち物が戻る', () => {
    g.world.enterScene('inn', 6, 8, 'left');
    g.progress.setFlag('x');
    g.progress.giveItem('brooch');
    expect(g.save.saveGame()).toBe(true);
    expect(g.save.slotInfo('save')?.scene).toBe('inn');
    expect(g.save.slotInfo('save')?.at).toBeTypeOf('number');

    g.save.newGame();
    expect(g.progress.progress.flags.size).toBe(0);
    expect(g.save.loadGame()).toBe(true);
    const h = g.world.hero;
    expect([g.world.scene().def.id, h.x, h.y, h.dir]).toEqual(['inn', 6, 8, 'left']);
    expect(g.progress.hasFlag('x')).toBe(true);
    expect(g.progress.hasItem('brooch')).toBe(true);
  });

  it('中断データはセーブとは別に残り、はじめからにすると消える', () => {
    g.world.enterScene('inn', 6, 8, 'left');
    g.progress.setFlag('saved');
    g.save.saveGame();
    // セーブのあとも遊んで、中断する
    g.progress.setFlag('later');
    g.world.enterScene('town', 11, 17, 'up');
    expect(g.save.suspendGame()).toBe(true);
    expect(g.save.slotInfo('save')?.scene).toBe('inn');
    expect(g.save.slotInfo('suspend')?.scene).toBe('town');

    // はじめから：中断した続きは消えるが、セーブは残る
    g.save.newGame();
    expect(g.save.hasSuspend()).toBe(false);
    expect(g.save.hasSave()).toBe(true);
  });

  it('中断したところからの再開と、セーブを押すと中断データが消えること', () => {
    g.progress.setFlag('saved');
    g.save.saveGame();
    g.progress.setFlag('later');
    g.save.suspendGame();
    expect(g.save.loadGame('suspend')).toBe(true);
    expect(g.progress.hasFlag('later')).toBe(true);
    expect(g.save.hasSuspend()).toBe(false);
    // セーブは前のまま（中断で上書きされていない）
    expect(g.save.loadGame('save')).toBe(true);
    expect(g.progress.hasFlag('later')).toBe(false);
    // セーブすると、残っていた中断データは消える（セーブのほうが新しいため）
    g.save.suspendGame();
    g.save.saveGame();
    expect(g.save.hasSuspend()).toBe(false);
  });

  it('人のいる場所で読み込んだら、その人が隣へよけ、どいたら戻る', () => {
    const n = g.world.scene().ents.find((e) => !e.hero && !e.r)!;
    localStorage.setItem('pixel-town:save', JSON.stringify({ v: 1, scene: 'town', x: n.home.x, y: n.home.y, dir: 'up', flags: [], items: [] }));
    g.save.loadGame();
    const h = g.world.hero;
    expect([h.x, h.y]).toEqual([n.home.x, n.home.y]);
    expect(Math.abs(n.x - h.x) + Math.abs(n.y - h.y)).toBe(1);
    expect(g.world.solid(n.x, n.y)).toBe(false);
    g.entities.place(h, 11, 18, 'up');
    expect(walkHome(g, n)).toEqual([n.home.x, n.home.y, n.home.dir]);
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

  it('はじめから：中断データがあるときだけ確かめる。セーブは残る', () => {
    // セーブだけなら、確かめずに始まる（セーブは消えない）
    g.progress.setFlag('x');
    g.save.saveGame();
    g.title.openTitle();
    expect(g.title.titleSelect(0)).toBe('started');
    expect(g.progress.hasFlag('x')).toBe(false);
    expect(g.save.hasSave()).toBe(true);

    // 中断データがあると確かめる。カーソルは「やめる」から
    g.save.suspendGame();
    g.title.openTitle();
    expect(g.title.titleSelect(0)).toBe('asked');
    expect(g.title.title).toMatchObject({ mode: 'confirmNew' });
    expect(g.title.titleItems(g.title.title!)[g.title.title!.cursor]).toBe('cancel');
    expect(g.title.titleActivate()).toBe('back');
    expect(g.title.title).toMatchObject({ mode: 'top', cursor: 0, note: '' });
    expect(g.title.titleBack()).toBe(false);

    g.title.titleSelect(0);
    expect(g.title.titleSelect(0)).toBe('started');
    expect(g.save.hasSuspend()).toBe(false);
    expect(g.save.hasSave()).toBe(true);
  });

  it('つづきから：片方だけならそのまま始め、両方あれば新しいほうを選んだ状態で選ばせる', () => {
    // セーブだけ
    g.progress.setFlag('s');
    g.save.saveGame();
    g.save.newGame();
    g.title.openTitle();
    expect(g.title.titleSelect(1)).toBe('started');
    expect(g.progress.hasFlag('s')).toBe(true);

    // 両方：中断データのほうが新しい
    g.progress.setFlag('later');
    g.save.suspendGame();
    g.title.openTitle();
    expect(g.title.titleSelect(1)).toBe('asked');
    const t = () => g.title.title!;
    expect(t().mode).toBe('pick');
    expect(g.title.titleItems(t())[t().cursor]).toBe('resume');
    // やめると「つづきから」に戻る
    g.title.titleBack();
    expect(t()).toMatchObject({ mode: 'top', cursor: 1 });
    // セーブから：中断データは残る
    g.title.titleSelect(1);
    expect(g.title.titleSelect(g.title.titleItems(t()).indexOf('load'))).toBe('started');
    expect(g.progress.hasFlag('later')).toBe(false);
    expect(g.save.hasSuspend()).toBe(true);
    // 中断データだけが新しいまま残っているので、次は中断したところから
    g.title.openTitle();
    g.title.titleSelect(1);
    expect(g.title.titleSelect(g.title.titleItems(t()).indexOf('resume'))).toBe('started');
    expect(g.progress.hasFlag('later')).toBe(true);
    expect(g.save.hasSuspend()).toBe(false);
  });

  it('タイトルの「せってい」は設定だけを開き、もどるとタイトルに戻る', () => {
    g.title.openTitle();
    expect(g.title.titleSelect(2)).toBe('settings');
    expect(g.menu.menu?.page).toBe('settings');
    g.menu.menuBack();
    expect(g.menu.menu).toBeNull();
    expect(g.title.title).not.toBeNull();
  });

  it('「いつもダッシュ」は初めはオフで、切り替えると次に開いたときも残る', async () => {
    const { changeSetting } = g.menu;
    const load = async () => (await import('../logic/settings')).settings.autoDash;
    expect(await load()).toBe(false);
    changeSetting('autoDash', 1, true);
    expect(await load()).toBe(true);
    g = await freshGame();
    expect(await load()).toBe(true);
  });

  it('メニューの「セーブ」：前のセーブがあるときだけ、上書きを確かめる', () => {
    const saveRow = g.menu.menuRows('top').findIndex((r) => r.kind === 'save');
    // はじめてのセーブは確かめずに記録する
    g.menu.openMenu();
    expect(g.menu.menuSelect(saveRow)).toBe('save');
    expect(g.menu.menu).toBeNull();
    expect(g.save.hasSave()).toBe(true);
    g.dialog.closeDialog();

    // 2 回目からは確かめる。カーソルは「はい」から。前の記録の場所を出す
    g.progress.setFlag('x');
    g.menu.openMenu();
    g.menu.menuSelect(saveRow);
    expect(g.menu.menu).toMatchObject({ page: 'confirm', cursor: 0, confirm: { pending: 'save' } });
    expect(g.menu.confirmText('save')).toMatch(new RegExp(`^${SCENE_NAMES[g.save.slotInfo('save')!.scene!]} .+に上書きします。\\nよろしいですか？$`));
    // いいえ：上書きせず、いちばん上の「セーブ」に戻る
    expect(g.menu.menuSelect(1)).toBe('cancel');
    expect(g.menu.menu).toEqual({ page: 'top', cursor: saveRow });
    g.save.loadGame();
    expect(g.progress.hasFlag('x')).toBe(false);
    // はい：上書きする
    g.progress.setFlag('x');
    g.menu.menuSelect(saveRow);
    expect(g.menu.menuActivate()).toBe('save');
    g.save.newGame();
    g.save.loadGame();
    expect(g.progress.hasFlag('x')).toBe(true);
  });

  it('メニューの「タイトルへ」：セーブしてもどる・そのままもどる・やめる', () => {
    const toTitleRow = () => g.menu.menuRows('top').findIndex((r) => r.kind === 'page' && r.page === 'toTitle');
    const openToTitle = () => {
      g.menu.openMenu();
      g.menu.menuSelect(toTitleRow());
      expect(g.menu.menu).toEqual({ page: 'toTitle', cursor: 0 });
    };

    // セーブしてもどる（はじめてのセーブなので確かめない）
    g.progress.setFlag('a');
    openToTitle();
    expect(g.menu.menuActivate()).toBe('save');
    expect(g.menu.menu).toBeNull();
    expect(g.title.title?.canContinue).toBe(true);
    g.title.titleSelect(1);
    expect(g.progress.hasFlag('a')).toBe(true);

    // セーブしてもどる（2 回目）：上書きを確かめ、いいえならタイトルへのページに戻る
    openToTitle();
    g.menu.menuSelect(0);
    expect(g.menu.menu).toMatchObject({ page: 'confirm', cursor: 0, confirm: { pending: 'saveAndTitle' } });
    g.menu.menuBack();
    expect(g.menu.menu).toEqual({ page: 'toTitle', cursor: 0 });
    expect(g.title.title).toBeNull();

    // そのままもどる：確かめずに戻り、中断データを書く。セーブは前のまま
    g.menu.closeMenu();
    g.progress.setFlag('b');
    openToTitle();
    expect(g.menu.menuSelect(1)).toBe('ok');
    expect(g.title.title).not.toBeNull();
    expect(g.save.hasSuspend()).toBe(true);
    g.save.loadGame('save');
    expect(g.progress.hasFlag('b')).toBe(false);
    g.title.openTitle();
    g.title.titleSelect(1);
    expect(g.title.titleSelect(g.title.titleItems(g.title.title!).indexOf('resume'))).toBe('started');
    expect(g.progress.hasFlag('b')).toBe(true);

    // やめる：タイトルは開かず、いちばん上の「タイトルへ」に戻る
    openToTitle();
    expect(g.menu.menuSelect(2)).toBe('cancel');
    expect(g.menu.menu).toEqual({ page: 'top', cursor: toTitleRow() });
    expect(g.title.title).toBeNull();
  });

  it('メニューの下のページから戻ると、いちばん上のその項目に戻る', () => {
    g.menu.openMenu();
    const rows = g.menu.menuRows('top');
    for (const page of ['settings', 'help'] as const) {
      const i = rows.findIndex((r) => r.kind === 'page' && r.page === page);
      g.menu.menuSelect(i);
      expect(g.menu.menu?.page).toBe(page);
      g.menu.menuBack();
      expect(g.menu.menu).toEqual({ page: 'top', cursor: i });
    }
  });
});
