// Fast piece-tracking solver for cross / F2L pair problems (cubie coordinates, IDA* with pattern tables).
// A "piece coordinate" = pos*ori_count + ori. Corners: 8*3 = 24 values, edges: 12*2 = 24 values.
import { CUBIE_MOVES, FACE_MOVES, type Cubie } from "./cube.ts";

export const NMOVES = 18;
// cornerMove[m*24 + coord] -> coord, edgeMove likewise
export const cornerMove = new Uint8Array(NMOVES * 24);
export const edgeMove = new Uint8Array(NMOVES * 24);
for (let m = 0; m < NMOVES; m++) {
  const mv = CUBIE_MOVES[m];
  for (let pos = 0; pos < 8; pos++)
    for (let o = 0; o < 3; o++) {
      const i = mv.cp.indexOf(pos); // new position of the piece that was at pos
      cornerMove[m * 24 + pos * 3 + o] = i * 3 + ((o + mv.co[i]) % 3);
    }
  for (let pos = 0; pos < 12; pos++)
    for (let o = 0; o < 2; o++) {
      const i = mv.ep.indexOf(pos);
      edgeMove[m * 24 + pos * 2 + o] = i * 2 + ((o + mv.eo[i]) % 2);
    }
}
const FACE_OF = (m: number) => Math.floor(m / 3); // U R F D L B
const OPP = [3, 4, 5, 0, 1, 2];

/** Coordinates of a given piece inside a cubie state. */
export function cornerCoord(c: Cubie, piece: number) {
  const pos = c.cp.indexOf(piece);
  return pos * 3 + c.co[pos];
}
export function edgeCoord(c: Cubie, piece: number) {
  const pos = c.ep.indexOf(piece);
  return pos * 2 + c.eo[pos];
}

// Cross edges DR DF DL DB = pieces 4..7 (solved coords 8,10,12,14)
// Slots: FR = corner DFR(4) + edge FR(8); FL = DLF(5)+FL(9); BL = DBL(6)+BL(10); BR = DRB(7)+BR(11)
export const SLOTS = [
  { name: "FR", corner: 4, edge: 8 },
  { name: "FL", corner: 5, edge: 9 },
  { name: "BL", corner: 6, edge: 10 },
  { name: "BR", corner: 7, edge: 11 },
];
const CROSS = [4, 5, 6, 7];

// ---------- tables ----------
let crossTable: Int8Array | null = null; // 24^4
let crossEdgeTables: (Int8Array | null)[] = [null, null, null, null]; // cross + slot edge: 24^5
let crossCornerTables: (Int8Array | null)[] = [null, null, null, null]; // cross + slot corner: 24^5
let pairTables: (Int8Array | null)[] = [null, null, null, null]; // corner*24+edge

function bfs(size: number, solvedIdx: number, decode: (idx: number, out: Uint8Array) => void, encode: (s: Uint8Array) => number, nPieces: number, isCorner: boolean[]): Int8Array {
  const dist = new Int8Array(size).fill(-1);
  const queue = new Int32Array(size);
  let head = 0, tail = 0;
  dist[solvedIdx] = 0;
  queue[tail++] = solvedIdx;
  const s = new Uint8Array(nPieces);
  const t = new Uint8Array(nPieces);
  while (head < tail) {
    const idx = queue[head++];
    decode(idx, s);
    const d = dist[idx];
    for (let m = 0; m < NMOVES; m++) {
      for (let k = 0; k < nPieces; k++) t[k] = isCorner[k] ? cornerMove[m * 24 + s[k]] : edgeMove[m * 24 + s[k]];
      const j = encode(t);
      if (dist[j] < 0) {
        dist[j] = d + 1;
        queue[tail++] = j;
      }
    }
  }
  return dist;
}

const enc = (s: Uint8Array) => {
  let x = 0;
  for (let k = 0; k < s.length; k++) x = x * 24 + s[k];
  return x;
};
const decN = (n: number) => (idx: number, out: Uint8Array) => {
  for (let k = n - 1; k >= 0; k--) {
    out[k] = idx % 24;
    idx = Math.floor(idx / 24);
  }
};

export function getCrossTable(): Int8Array {
  if (!crossTable) crossTable = bfs(24 ** 4, enc(Uint8Array.from([8, 10, 12, 14])), decN(4), enc, 4, [false, false, false, false]);
  return crossTable;
}
function getCrossEdge(slot: number) {
  if (!crossEdgeTables[slot]) {
    const e = SLOTS[slot].edge * 2;
    crossEdgeTables[slot] = bfs(24 ** 5, enc(Uint8Array.from([8, 10, 12, 14, e])), decN(5), enc, 5, [false, false, false, false, false]);
  }
  return crossEdgeTables[slot]!;
}
function getCrossCorner(slot: number) {
  if (!crossCornerTables[slot]) {
    const c = SLOTS[slot].corner * 3;
    crossCornerTables[slot] = bfs(24 ** 5, enc(Uint8Array.from([8, 10, 12, 14, c])), decN(5), enc, 5, [false, false, false, false, true]);
  }
  return crossCornerTables[slot]!;
}
function getPair(slot: number) {
  if (!pairTables[slot]) {
    const c = SLOTS[slot].corner * 3, e = SLOTS[slot].edge * 2;
    pairTables[slot] = bfs(576, c * 24 + e, (idx, out) => { out[0] = Math.floor(idx / 24); out[1] = idx % 24; }, (s) => s[0] * 24 + s[1], 2, [true, false]);
  }
  return pairTables[slot]!;
}

/** Pre-build tables (call from a worker at startup). `big` builds the 24^5 tables for the given slots. */
export function warmup(slots: number[] = [0], big = true) {
  getCrossTable();
  for (const s of slots) {
    getPair(s);
    if (big) {
      getCrossEdge(s);
      getCrossCorner(s);
    }
  }
}

export interface SolveOptions {
  cross: boolean; // cross must be solved at the end
  slots: number[]; // slots that must be solved at the end
  moves?: string[]; // allowed moves (subset of FACE_MOVES), default all 18
  maxSolutions?: number;
  extraDepth?: number; // also return solutions this many moves longer than optimal
  maxDepth?: number;
  nodeLimit?: number;
}

/** Find solutions (as move strings) for the tracked pieces of a cubie state. */
export function solvePieces(c: Cubie, opts: SolveOptions): { solutions: string[]; optimal: number } {
  const moveIdx = (opts.moves ?? FACE_MOVES).map((m) => FACE_MOVES.indexOf(m)).filter((i) => i >= 0);
  const useBig = opts.cross && opts.slots.length > 0;
  const pieces: { coord: number; corner: boolean }[] = [];
  if (opts.cross) CROSS.forEach((p) => pieces.push({ coord: edgeCoord(c, p), corner: false }));
  for (const s of opts.slots) {
    pieces.push({ coord: cornerCoord(c, SLOTS[s].corner), corner: true });
    pieces.push({ coord: edgeCoord(c, SLOTS[s].edge), corner: false });
  }
  const crossT = opts.cross ? getCrossTable() : null;
  const pairT = opts.slots.map(getPair);
  // big (cross + piece) tables only for the first (target) slot; others use the small pair table
  const ceT = useBig ? [getCrossEdge(opts.slots[0])] : [];
  const ccT = useBig ? [getCrossCorner(opts.slots[0])] : [];
  const n = pieces.length;
  const state = new Uint8Array(n);
  pieces.forEach((p, i) => (state[i] = p.coord));
  const isCorner = pieces.map((p) => p.corner);
  const off = opts.cross ? 4 : 0;

  const h = (s: Uint8Array) => {
    let best = 0;
    let crossIdx = 0;
    if (crossT) {
      crossIdx = ((s[0] * 24 + s[1]) * 24 + s[2]) * 24 + s[3];
      best = crossT[crossIdx];
    }
    for (let k = 0; k < opts.slots.length; k++) {
      const cc = s[off + 2 * k], ec = s[off + 2 * k + 1];
      const p = pairT[k][cc * 24 + ec];
      if (p > best) best = p;
      if (useBig && k === 0) {
        const a = ceT[k][crossIdx * 24 + ec];
        if (a > best) best = a;
        const b = ccT[k][crossIdx * 24 + cc];
        if (b > best) best = b;
      }
    }
    return best;
  };

  const solutions: string[] = [];
  const maxSol = opts.maxSolutions ?? 8;
  const path: number[] = [];
  let nodes = 0;
  const limit = opts.nodeLimit ?? 30_000_000;
  const stack: Uint8Array[] = [];
  for (let d = 0; d <= 30; d++) stack.push(new Uint8Array(n));

  function dfs(s: Uint8Array, depth: number, bound: number, last: number): void {
    if (solutions.length >= maxSol || nodes > limit) return;
    const hv = h(s);
    if (hv === 0 && depth === bound) {
      solutions.push(path.map((m) => FACE_MOVES[m]).join(" "));
      return;
    }
    if (depth + hv > bound || depth >= bound) return;
    const t = stack[depth + 1];
    for (const m of moveIdx) {
      const f = FACE_OF(m);
      if (last >= 0) {
        const lf = FACE_OF(last);
        if (f === lf) continue;
        if (OPP[f] === lf && f > lf) continue; // canonical order for commuting opposite faces
      }
      nodes++;
      for (let k = 0; k < n; k++) t[k] = isCorner[k] ? cornerMove[m * 24 + s[k]] : edgeMove[m * 24 + s[k]];
      path.push(m);
      dfs(t, depth + 1, bound, m);
      path.pop();
      if (solutions.length >= maxSol) return;
    }
  }

  const start = h(state);
  let optimal = -1;
  const maxDepth = opts.maxDepth ?? 20;
  for (let bound = start; bound <= maxDepth; bound++) {
    stack[0].set(state);
    dfs(stack[0], 0, bound, -1);
    if (solutions.length && optimal < 0) {
      optimal = bound;
      if (!opts.extraDepth) break;
    }
    if (optimal >= 0 && bound >= optimal + (opts.extraDepth ?? 0)) break;
    if (nodes > limit) break;
  }
  return { solutions, optimal };
}

/** All optimal cross solutions (exact, via the cross table). */
export function crossSolutions(c: Cubie, max = 12): { solutions: string[]; optimal: number } {
  return solvePieces(c, { cross: true, slots: [], maxSolutions: max });
}

export function crossDistance(c: Cubie): number {
  const t = getCrossTable();
  const s = CROSS.map((p) => edgeCoord(c, p));
  return t[((s[0] * 24 + s[1]) * 24 + s[2]) * 24 + s[3]];
}
