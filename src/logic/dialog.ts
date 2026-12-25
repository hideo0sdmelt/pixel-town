/*
 * 会話の状態（ページ送り・文字送り・選択肢）。表示は ui/dialogBox.ts が受け持つ。
 */
import type { Entity } from './entities';
import { settings, type TextSpeed } from './settings';

export interface Dialog {
  name: string;
  /** ページごとの文字の配列 */
  pages: string[][];
  /** 今のページ */
  i: number;
  /** 今のページで表示している文字数 */
  n: number;
  /** 文字送りの経過時間（秒） */
  acc: number;
  npc: Entity | null;
  /** 最後のページを出し終えたら出す選択肢と、選んでいる番号 */
  choice: { options: string[]; cursor: number } | null;
}

/** 速さごとの、1 文字を出す間隔（秒）。0 なら一度に全部出す */
const CHAR_TIME: Record<TextSpeed, number> = { slow: 0.07, normal: 0.035, fast: 0.015, instant: 0 };

export let dlg: Dialog | null = null;
/** 最後に閉じた選択肢つきの会話で選ばれた番号（選択肢がなければ -1） */
export let lastChoice = -1;

export function openDialog(name: string, pages: string[], npc: Entity | null = null, options?: string[]) {
  dlg = {
    name,
    pages: pages.map((p) => Array.from(p)),
    i: 0,
    n: 0,
    acc: 0,
    npc,
    choice: options?.length ? { options, cursor: 0 } : null,
  };
}

/** 今、選択肢を選んでいるところか（最後のページを出し終えたあと） */
export function choosing(): boolean {
  if (!dlg?.choice) return false;
  return dlg.i === dlg.pages.length - 1 && dlg.n >= dlg.pages[dlg.i].length;
}

/** 上下で選択肢を選ぶ。動いたら true */
export function moveChoice(delta: number): boolean {
  if (!choosing()) return false;
  const c = dlg!.choice!;
  const next = Math.max(0, Math.min(c.options.length - 1, c.cursor + delta));
  if (next === c.cursor) return false;
  c.cursor = next;
  return true;
}

export function closeDialog() {
  lastChoice = dlg?.choice ? dlg.choice.cursor : -1;
  if (dlg?.npc) {
    dlg.npc.talking = false;
    dlg.npc.timer = 1.5 + Math.random() * 2;
  }
  dlg = null;
}

/** A ボタン：文字送り中なら全部出し、出し終わっていれば次のページへ、最後なら閉じる（選択肢があれば、選んでいるもので決める） */
export function advanceDialog() {
  if (!dlg) return;
  const p = dlg.pages[dlg.i];
  if (dlg.n < p.length) {
    dlg.n = p.length;
  } else if (dlg.i < dlg.pages.length - 1) {
    dlg.i++;
    dlg.n = 0;
    dlg.acc = 0;
  } else {
    closeDialog();
  }
}

/** B ボタン：選択肢なら最後のもの（いいえ）で決める。そうでなければ A と同じく先へ進める */
export function cancelDialog() {
  if (choosing()) {
    const c = dlg!.choice!;
    c.cursor = c.options.length - 1;
  }
  advanceDialog();
}

export function updateDialog(dt: number) {
  if (!dlg) return;
  const p = dlg.pages[dlg.i];
  if (dlg.n < p.length) {
    const t = CHAR_TIME[settings.textSpeed];
    dlg.acc += dt;
    dlg.n = t > 0 ? Math.min(p.length, Math.floor(dlg.acc / t)) : p.length;
  }
}
