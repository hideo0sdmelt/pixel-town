/*
 * 場面ごとの背景。初めて使うときに描いて、あとは使い回す。
 */
import type { SceneId } from '../data/types';
import type { Scene } from '../logic/world';
import { buildCave } from './caveTiles';
import { buildInn } from './innTiles';
import { buildTown, buildTownPieces, type Piece } from './townTiles';

const BUILDERS = { town: buildTown, inn: buildInn, cave: buildCave };
/** 描いた絵と、そのときの場面の番号（rev）。地図が変わって番号が進んだら描き直す */
const cache = new Map<SceneId, { rev: number; bg: HTMLCanvasElement }>();

/** 背景の絵。まわりに PAD マスの余白がある（canvas.ts の makeBackground） */
export function backgroundOf(s: Scene): HTMLCanvasElement {
  let c = cache.get(s.def.id);
  if (c?.rev !== s.rev) {
    c = { rev: s.rev, bg: BUILDERS[s.def.tileset](s) };
    cache.set(s.def.id, c);
  }
  return c.bg;
}

/** 人と重なる建物の絵（ない場面もある） */
const PIECE_BUILDERS: Partial<Record<Scene['def']['tileset'], (s: Scene) => Piece[]>> = { town: buildTownPieces };
const pieceCache = new Map<SceneId, Piece[]>();

export function piecesOf(s: Scene): Piece[] {
  let p = pieceCache.get(s.def.id);
  if (!p) {
    p = PIECE_BUILDERS[s.def.tileset]?.(s) ?? [];
    pieceCache.set(s.def.id, p);
  }
  return p;
}
