import { OLL, OLL_2LOOK } from "../data/oll";
import { PLL, PLL_2LOOK } from "../data/pll";
import F2L from "../data/f2l.json";
import ZBLL from "../data/zbll.json";
import { applyAlg, invertAlg, solved, toCubie, type Cubie, type State, cubieMultiply, fromCubie, randomInt } from "../cube/cube.ts";
import { U_POW, canonicalLL } from "../cube/llcase.ts";
import { randomSubsetCubie, SUBSETS, scrambleForCubie } from "../cube/solver333.ts";
import { standardFromRotated } from "../cube/orient.ts";

export interface AlgCase {
  id: string;
  name: string;
  group: string;
  algs: string[];
  setup?: string; // state = applyAlg(solved, setup); defaults to inverse of algs[0]
  generated?: boolean;
}

export type ViewKind = "oll" | "ll" | "f2l";

export interface AlgSet {
  id: string;
  name: string;
  short: string;
  description: string;
  view: ViewKind;
  kind: "ll" | "f2l";
  cases: AlgCase[];
  presets?: { name: string; ids: string[] }[];
  note?: string;
}

export const ALG_SETS: AlgSet[] = [
  {
    id: "oll",
    name: "OLL",
    short: "Orient last layer",
    description: "57 cases that orient the whole last layer in one look.",
    view: "oll",
    kind: "ll",
    cases: OLL,
    presets: [{ name: "2-look OLL", ids: OLL_2LOOK }],
  },
  {
    id: "pll",
    name: "PLL",
    short: "Permute last layer",
    description: "21 cases that solve the oriented last layer.",
    view: "ll",
    kind: "ll",
    cases: PLL,
    presets: [{ name: "2-look PLL", ids: PLL_2LOOK }],
  },
  {
    id: "f2l",
    name: "F2L",
    short: "First two layers",
    description: "The 41 F2L cases (front-right slot) with computer-optimal, finger-friendly solutions.",
    view: "f2l",
    kind: "f2l",
    cases: F2L as AlgCase[],
  },
  {
    id: "zbll",
    name: "ZBLL",
    short: "Zborowski-Bruchem LL",
    description: "472 cases that solve the last layer when edges are already oriented, grouped by OCLL set (T, U, L, H, Pi, S, AS).",
    view: "ll",
    kind: "ll",
    cases: ZBLL as AlgCase[],
    note: "ZBLL solutions are computer-generated (two-phase) so they are correct but not finger-friendly. Paste your preferred algs into each case (or bulk import) and they become your default.",
  },
];

export const SET_MAP: Record<string, AlgSet> = Object.fromEntries(ALG_SETS.map((s) => [s.id, s]));

const stateCache = new Map<string, State>();
export function caseState(set: AlgSet, c: AlgCase): State {
  const key = set.id + ":" + c.id;
  let s = stateCache.get(key);
  if (!s) {
    s = applyAlg(solved(), c.setup ?? invertAlg(c.algs[0]));
    // normalize whole-cube rotations so the case is shown with standard orientation
    let cc = toCubie(s);
    if (set.kind === "ll" && set.id !== "oll") {
      // show the case in the post-AUF with the fewest displaced pieces (standard diagrams)
      let best = cc, bestN = 99;
      for (const u of U_POW) {
        const d = cubieMultiply(u, cc);
        const n = d.cp.slice(0, 4).filter((x, i) => x !== i).length + d.ep.slice(0, 4).filter((x, i) => x !== i).length;
        if (n < bestN) { best = d; bestN = n; }
      }
      cc = best;
    }
    s = fromCubie(cc);
    stateCache.set(key, s);
  }
  return s;
}

export function caseCubie(set: AlgSet, c: AlgCase): Cubie {
  return toCubie(caseState(set, c));
}

/** Does `alg` solve case `c` (up to AUF)? */
export function algSolvesCase(set: AlgSet, c: AlgCase, alg: string): boolean {
  try {
    const target = caseCubie(set, c);
    const got = toCubie(applyAlg(solved(), invertAlg(alg)));
    if (set.kind === "f2l") {
      // F2L pieces must be solved after the alg, from the case state (try AUF before)
      for (const u of U_POW) {
        const after = toCubie(applyAlg(fromCubie(cubieMultiply(target, u)), alg));
        let ok = true;
        for (let i = 4; i < 8; i++) if (after.cp[i] !== i || after.co[i]) ok = false;
        for (let i = 4; i < 12; i++) if (after.ep[i] !== i || after.eo[i]) ok = false;
        if (ok) return true;
      }
      return false;
    }
    for (let i = 4; i < 8; i++) if (got.cp[i] !== i || got.co[i]) return false;
    for (let i = 4; i < 12; i++) if (got.ep[i] !== i || got.eo[i]) return false;
    const mode = set.id === "oll" ? "oll" : "full";
    return canonicalLL(got, mode) === canonicalLL(target, mode);
  } catch {
    return false;
  }
}

const PLL_PERM_SPEC = SUBSETS.pll;

/** Random training state for a case + the AUF the solver must do first. */
export async function trainingScramble(set: AlgSet, c: AlgCase): Promise<{ scramble: string; preAuf: string }> {
  const caseC = caseCubie(set, c);
  const a = randomInt(4);
  let before: Cubie;
  if (set.id === "oll") before = randomSubsetCubie(PLL_PERM_SPEC);
  else if (set.kind === "f2l") before = randomSubsetCubie(SUBSETS.ll);
  else before = U_POW[randomInt(4)];
  // state = before * case * U^a  -> solver does U^-a then the alg
  let st = cubieMultiply(cubieMultiply(before, caseC), U_POW[a]);
  // F2L is trained white-cross-on-bottom: scramble in standard orientation, then the solver does z2
  if (set.kind === "f2l") st = standardFromRotated(st, "z2");
  const scramble = await scrambleForCubie(st);
  const preAuf = ["", "U'", "U2", "U"][a];
  return { scramble, preAuf };
}

/** PLL arrows: from the piece's current U-face position to its home. */
const CORNER_U = [8, 6, 0, 2];
const EDGE_U = [5, 7, 3, 1];
export function pllArrows(c: Cubie): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 4; i++) if (c.cp[i] !== i && c.cp[i] < 4) out.push([CORNER_U[i], CORNER_U[c.cp[i]]]);
  for (let i = 0; i < 4; i++) if (c.ep[i] !== i && c.ep[i] < 4) out.push([EDGE_U[i], EDGE_U[c.ep[i]]]);
  return out;
}

/** Sticker mask for F2L images: show only pieces that don't belong to the U layer. */
const U_LAYER = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 18, 19, 20, 36, 37, 38, 45, 46, 47]);
export function f2lMask(s: State): boolean[] {
  return Array.from(s, (sticker) => !U_LAYER.has(sticker));
}

/**
 * How often a case comes up in real solves, relative to the others in its set:
 * the number of distinct states U^a · case · U^b (all equally likely in a random solve).
 */
const freqCache = new Map<string, number>();
export function caseFrequency(set: AlgSet, c: AlgCase): number {
  const key = `${set.id}:${c.id}`;
  let f = freqCache.get(key);
  if (f === undefined) {
    const base = caseCubie(set, c);
    const seen = new Set<string>();
    for (const a of U_POW) for (const b of U_POW) {
      const x = cubieMultiply(cubieMultiply(a, base), b);
      // OLL cases are defined by orientation only
      seen.add((set.id === "oll" ? [x.co, x.eo] : [x.cp, x.co, x.ep, x.eo]).map((v) => v.join(",")).join("|"));
    }
    f = seen.size;
    freqCache.set(key, f);
  }
  return f;
}
