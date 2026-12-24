/*
 * データに出てくるフラグを集める。デバッグメニューの一覧と、データの検査で使う。
 */
import type { Check, EventDef, Reaction, SceneDef, Step } from '../data/types';
import { isPages } from './interact';

/** used：条件に使っているフラグ　set：どこかで立つフラグ */
export function collectFlags(defs: SceneDef[]) {
  const used = new Set<string>();
  const set = new Set<string>();

  const cond = (c?: Check) => {
    if (c?.flag) used.add(c.flag);
    if (c?.not) used.add(c.not);
  };
  const steps = (list: Step[]) => {
    for (const s of list) {
      if ('set' in s) set.add(s.set);
      else if ('ask' in s) {
        steps(s.yes);
        steps(s.no);
      } else if ('if' in s) {
        cond(s.if);
        steps(s.then);
        steps(s.else ?? []);
      }
    }
  };
  const events = (list: EventDef[] = []) => {
    for (const e of list) {
      cond(e.if);
      steps(e.steps);
    }
  };
  const reaction = (r?: Reaction) => {
    if (r && !isPages(r)) events(r);
  };

  for (const d of defs) {
    for (const p of d.pickups ?? []) set.add(p.flag);
    for (const c of [...(d.changes ?? []), ...d.warps]) cond(c.if);
    for (const r of [d.examine, d.signs ?? {}, d.spots ?? {}].flatMap((o) => Object.values(o))) reaction(r);
    for (const b of d.buildings ?? []) {
      reaction(b.msg);
      reaction(b.window);
    }
    events(d.triggers);
    for (const n of d.npcs) {
      cond(n.if);
      for (const f of n.forms ?? []) cond(f.if);
      events(n.events);
    }
  }
  return { used, set };
}
