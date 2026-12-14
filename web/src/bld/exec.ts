// Generates execution algs for BLD methods by search (setup + swap alg), and simulates plans.
import { algPerm, IDENTITY, composePerm, invertPerm, MOVE_PERMS, invertSeq, expandAlg, type Perm } from "../cube/cube.ts";

export const T_PERM = "R U R' U' R' F R2 U' R' U' R U R' F'";
export const Y_MOD = "R U' R' U' R U R' F' R U R' U' R' F R";
export const JB_PERM = "R U R' F' R U R' U' R' F R2 U' R'";

const FACE_SETUP_MOVES = ["U", "U'", "U2", "D", "D'", "D2", "R", "R'", "R2", "L", "L'", "L2", "F", "F'", "F2", "B", "B'", "B2"];
const WIDE_SETUP_MOVES = ["d", "d'", "d2", "l", "l'", "l2", "r", "r'", "r2", "u", "u'", "u2"];

function touched(p: Perm): number[] {
  const out: number[] = [];
  for (let i = 0; i < 54; i++) if (p[i] !== i) out.push(i);
  return out;
}

/**
 * Shortest S with S[from] = to for all maps and S fixing `fixed` positions.
 * IDDFS over the move list.
 */
export function findSetup(maps: [number, number][], fixed: number[], moves: string[], maxDepth = 4): string | null {
  const perms = moves.map((m) => MOVE_PERMS.get(m)!);
  const axis = (m: string) => "UDudyE".includes(m[0]) ? 0 : "RLrlxM".includes(m[0]) ? 1 : 2;
  const path: number[] = [];
  function ok(p: Perm) {
    for (const [a, b] of maps) if (p[a] !== b) return false;
    for (const x of fixed) if (p[x] !== x) return false;
    return true;
  }
  function dfs(p: Perm, depth: number): boolean {
    if (depth === 0) return ok(p);
    for (let i = 0; i < perms.length; i++) {
      if (path.length) {
        const last = moves[path[path.length - 1]];
        if (last[0].toLowerCase() === moves[i][0].toLowerCase()) continue;
        // avoid redundant orderings of commuting moves on the same axis
        if (axis(last) === axis(moves[i]) && last > moves[i]) continue;
      }
      path.push(i);
      if (dfs(composePerm(p, perms[i]), depth - 1)) return true;
      path.pop();
    }
    return false;
  }
  for (let d = 0; d <= maxDepth; d++) {
    path.length = 0;
    if (dfs(IDENTITY, d)) return path.map((i) => moves[i]).join(" ");
  }
  return null;
}

export interface SwapSystem {
  alg: string; // swap alg W
  buffer: number; // buffer sticker
  helper: number; // where the buffer sticker goes under W
  fixed: number[]; // positions setups must not disturb
  pieceStickers: (s: number) => number[]; // siblings of a sticker (same piece)
}

export function makeSwapSystem(alg: string, buffer: number, pieceStickers: (s: number) => number[]): SwapSystem {
  const W = algPerm(alg);
  const helper = W[buffer];
  const helperPiece = new Set(pieceStickers(helper));
  const fixed = touched(W).filter((x) => !helperPiece.has(x));
  return { alg, buffer, helper, fixed, pieceStickers };
}

/** Setup moves that bring target sticker t to the helper for swap system `sys`. */
export function setupFor(sys: SwapSystem, t: number, wide = true): string | null {
  // map every sticker of the target piece consistently: t -> helper, siblings -> helper siblings in the same rotation
  const ts = sys.pieceStickers(t);
  const hs = sys.pieceStickers(sys.helper);
  const k = ts.indexOf(t), h = hs.indexOf(sys.helper);
  const maps: [number, number][] = ts.map((s, i) => [s, hs[(i - k + h + hs.length) % hs.length]]);
  return findSetup(maps, sys.fixed, wide ? [...FACE_SETUP_MOVES, ...WIDE_SETUP_MOVES] : FACE_SETUP_MOVES, 3) ?? findSetup(maps, sys.fixed, FACE_SETUP_MOVES, 4);
}

export function conjugate(setup: string, alg: string) {
  return setup ? `[${setup}: ${alg}]` : alg;
}

export function flatten(alg: string) {
  return expandAlg(alg).join(" ");
}

export function inverse(alg: string) {
  return invertSeq(expandAlg(alg)).join(" ");
}

export { invertPerm };
