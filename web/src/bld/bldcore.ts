// Blindfolded core: letter schemes, piece/sticker tables, memo tracing.
import { CORNER_FACELETS, EDGE_FACELETS, type State } from "../cube/cube.ts";

// Speffz order: faces U L F R B D; corner stickers clockwise from top-left, edge stickers top,right,bottom,left.
const FACE_ORDER = [0, 4, 2, 1, 5, 3];
export const CORNER_STICKERS = FACE_ORDER.flatMap((f) => [0, 2, 8, 6].map((k) => f * 9 + k)); // 24, letter order
export const EDGE_STICKERS = FACE_ORDER.flatMap((f) => [1, 5, 7, 3].map((k) => f * 9 + k)); // 24, letter order
export const SPEFFZ = "ABCDEFGHIJKLMNOPQRSTUVWX";

export interface LetterScheme {
  corners: string; // 24 letters in CORNER_STICKERS order
  edges: string; // 24 letters in EDGE_STICKERS order
}
export const DEFAULT_SCHEME: LetterScheme = { corners: SPEFFZ, edges: SPEFFZ };

export function letterFor(scheme: LetterScheme, sticker: number): string {
  let i = CORNER_STICKERS.indexOf(sticker);
  if (i >= 0) return scheme.corners[i] ?? "?";
  i = EDGE_STICKERS.indexOf(sticker);
  if (i >= 0) return scheme.edges[i] ?? "?";
  return "";
}

export function stickerFor(scheme: LetterScheme, type: "corner" | "edge", letter: string): number {
  const s = type === "corner" ? scheme.corners : scheme.edges;
  const i = s.indexOf(letter.toUpperCase());
  return i < 0 ? -1 : (type === "corner" ? CORNER_STICKERS : EDGE_STICKERS)[i];
}

/** Labels for every facelet (for drawing a lettered net). */
export function schemeLabels(scheme: LetterScheme): (string | null)[] {
  const out: (string | null)[] = Array(54).fill(null);
  CORNER_STICKERS.forEach((s, i) => (out[s] = scheme.corners[i]));
  EDGE_STICKERS.forEach((s, i) => (out[s] = scheme.edges[i]));
  return out;
}

// piece lookup: sticker -> piece index & its sibling stickers
const cornerOf = new Map<number, number>();
CORNER_FACELETS.forEach((fs, p) => fs.forEach((s) => cornerOf.set(s, p)));
const edgeOf = new Map<number, number>();
EDGE_FACELETS.forEach((fs, p) => fs.forEach((s) => edgeOf.set(s, p)));
export const pieceOfSticker = (type: "corner" | "edge", s: number) => (type === "corner" ? cornerOf.get(s)! : edgeOf.get(s)!);
export const stickersOfPiece = (type: "corner" | "edge", p: number) => (type === "corner" ? CORNER_FACELETS[p] : EDGE_FACELETS[p]);

export interface TraceResult {
  targets: number[]; // sticker positions, in solve order
  cycleBreaks: number[]; // indices in targets that are cycle breaks
  inPlaceTwisted: number[]; // pieces solved in place but misoriented (listed for info)
  bufferMisoriented: boolean;
}

/**
 * Trace one piece type from `buffer` (a sticker position). state[pos] = sticker id that sits at pos,
 * and sticker ids equal their home positions, so state[pos] is "where this sticker belongs".
 */
export function trace(state: State, type: "corner" | "edge", buffer: number, order: number[]): TraceResult {
  const pieces = type === "corner" ? CORNER_FACELETS : EDGE_FACELETS;
  const bufPiece = pieceOfSticker(type, buffer);
  const visited = new Set<number>([bufPiece]);
  const twisted: number[] = [];
  pieces.forEach((fs, p) => {
    if (p === bufPiece) return;
    const inPlace = fs.every((s) => pieceOfSticker(type, state[s]) === p);
    const oriented = fs.every((s) => state[s] === s);
    if (oriented) visited.add(p);
    else if (inPlace) twisted.push(p);
  });
  // sticker on the buffer piece that corresponds to `buffer` orientation
  const targets: number[] = [];
  const breaks: number[] = [];
  let cycleStart = bufPiece;
  let pos = buffer;
  let guard = 0;
  while (guard++ < 100) {
    const t = state[pos];
    const tp = pieceOfSticker(type, t);
    if (tp === cycleStart) {
      if (cycleStart !== bufPiece) targets.push(t);
      // find next unvisited piece in letter order
      // prefer pieces that are not just misoriented in place (those are handled last)
      const next =
        order.find((s) => !visited.has(pieceOfSticker(type, s)) && !twisted.includes(pieceOfSticker(type, s))) ??
        order.find((s) => !visited.has(pieceOfSticker(type, s)));
      if (next === undefined) break;
      const p = pieceOfSticker(type, next);
      visited.add(p);
      breaks.push(targets.length);
      targets.push(next);
      cycleStart = p;
      pos = next;
      continue;
    }
    targets.push(t);
    visited.add(tp);
    pos = t;
  }
  const bufferMisoriented = !stickersOfPiece(type, bufPiece).every((s) => state[s] === s) && targets.length === 0;
  return { targets, cycleBreaks: breaks, inPlaceTwisted: twisted, bufferMisoriented };
}

export interface BldMethod {
  id: "op" | "m2" | "3style";
  name: string;
  edgeBuffer: number; // sticker position
  cornerBuffer: number;
  description: string;
}

export const METHODS: BldMethod[] = [
  { id: "op", name: "Old Pochmann (beginner)", edgeBuffer: 5, cornerBuffer: 0, description: "Edges: buffer UR, swap with UL using the T-perm. Corners: buffer UBL, swap with RDF using a modified Y-perm. One target at a time with simple setup moves." },
  { id: "m2", name: "M2 / OP", edgeBuffer: 28, cornerBuffer: 0, description: "Edges: buffer DF, every target is set up to UB and solved with M2. Corners stay Old Pochmann." },
  { id: "3style", name: "3-Style", edgeBuffer: 7, cornerBuffer: 8, description: "Buffers UF and UFR. Two targets at a time with an 8-10 move commutator. Fastest, most to learn." },
];
export const METHOD_MAP = Object.fromEntries(METHODS.map((m) => [m.id, m])) as Record<string, BldMethod>;

export interface Memo {
  edges: TraceResult;
  corners: TraceResult;
  parity: boolean;
}

export function memoFor(state: State, method: BldMethod, scheme: LetterScheme): Memo {
  const edgeOrder = scheme.edges.split("").map((_, i) => EDGE_STICKERS[i]);
  const cornerOrder = scheme.corners.split("").map((_, i) => CORNER_STICKERS[i]);
  const edges = trace(state, "edge", method.edgeBuffer, edgeOrder);
  const corners = trace(state, "corner", method.cornerBuffer, cornerOrder);
  return { edges, corners, parity: edges.targets.length % 2 === 1 };
}

export function pairs(letters: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < letters.length; i += 2) out.push(letters.slice(i, i + 2).join(""));
  return out;
}
