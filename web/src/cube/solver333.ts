// Bridge between our cubie model and cubing.js (two-phase solver), plus random-state subset generators.
import { type Cubie, parity, randomInt, invertSeq, toCubie, applyAlg, solved, expandAlg } from "./cube.ts";

// our Kociemba index -> cubing.js index
const CMAP = [0, 3, 2, 1, 4, 5, 6, 7];
const EMAP = [1, 0, 3, 2, 5, 4, 7, 6, 8, 9, 11, 10];

let kpuzzlePromise: Promise<any> | null = null;
async function kpuzzle() {
  if (!kpuzzlePromise)
    kpuzzlePromise = import("cubing/puzzles").then((m) => m.cube3x3x3.kpuzzle());
  return kpuzzlePromise;
}

export async function cubieToPattern(c: Cubie) {
  const kp = await kpuzzle();
  const { KPattern } = await import("cubing/kpuzzle");
  const cp = new Array(8), co = new Array(8), ep = new Array(12), eo = new Array(12);
  for (let i = 0; i < 8; i++) {
    cp[CMAP[i]] = CMAP[c.cp[i]];
    co[CMAP[i]] = c.co[i];
  }
  for (let i = 0; i < 12; i++) {
    ep[EMAP[i]] = EMAP[c.ep[i]];
    eo[EMAP[i]] = c.eo[i];
  }
  return new KPattern(kp, {
    EDGES: { pieces: ep, orientation: eo },
    CORNERS: { pieces: cp, orientation: co },
    CENTERS: { pieces: [0, 1, 2, 3, 4, 5], orientation: [0, 0, 0, 0, 0, 0], orientationMod: [1, 1, 1, 1, 1, 1] },
  });
}

/** Optimal-ish (two-phase) solution for a cubie state. */
export async function solveCubie(c: Cubie): Promise<string> {
  const { experimentalSolve3x3x3IgnoringCenters } = await import("cubing/search");
  const pat = await cubieToPattern(c);
  const alg = await experimentalSolve3x3x3IgnoringCenters(pat);
  return alg.toString();
}

/** A scramble that produces exactly this cubie state from solved. */
export async function scrambleForCubie(c: Cubie): Promise<string> {
  const sol = await solveCubie(c);
  if (!sol.trim()) return "";
  return invertSeq(expandAlg(sol)).join(" ");
}

/** Scramble whose resulting state equals the case set up by inverse of `alg` (rotation-normalized). */
export async function scrambleForAlg(alg: string, preAuf = "", postAuf = ""): Promise<string> {
  const st = applyAlg(solved(), `${preAuf} ${invertSeq(expandAlg(alg)).join(" ")} ${postAuf}`);
  // remove any whole-cube rotation the alg introduced by reading cubies relative to centers
  return scrambleForCubie(toCubie(st));
}

export interface SubsetSpec {
  cornerPerm: number[]; // positions whose pieces may permute
  cornerOri: number[]; // positions whose pieces may twist
  edgePerm: number[];
  edgeOri: number[];
}

function shuffleInto(arr: number[], positions: number[]) {
  const pieces = positions.map((p) => arr[p]);
  for (let i = pieces.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [pieces[i], pieces[j]] = [pieces[j], pieces[i]];
  }
  positions.forEach((p, k) => (arr[p] = pieces[k]));
}

export function randomSubsetCubie(spec: SubsetSpec): Cubie {
  const cp = [0, 1, 2, 3, 4, 5, 6, 7], co = new Array(8).fill(0);
  const ep = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], eo = new Array(12).fill(0);
  shuffleInto(cp, spec.cornerPerm);
  shuffleInto(ep, spec.edgePerm);
  if (parity(cp) !== parity(ep)) {
    if (spec.edgePerm.length >= 2) {
      const [a, b] = spec.edgePerm;
      [ep[a], ep[b]] = [ep[b], ep[a]];
    } else if (spec.cornerPerm.length >= 2) {
      const [a, b] = spec.cornerPerm;
      [cp[a], cp[b]] = [cp[b], cp[a]];
    }
  }
  // orientation is attached to the position after permuting; any piece in an ori-free position may twist
  let s = 0;
  spec.cornerOri.forEach((p, k) => {
    if (k === spec.cornerOri.length - 1) co[p] = (3 - (s % 3)) % 3;
    else {
      co[p] = randomInt(3);
      s += co[p];
    }
  });
  s = 0;
  spec.edgeOri.forEach((p, k) => {
    if (k === spec.edgeOri.length - 1) eo[p] = s % 2;
    else {
      eo[p] = randomInt(2);
      s += eo[p];
    }
  });
  return { cp, co, ep, eo };
}

const ALL_C = [0, 1, 2, 3, 4, 5, 6, 7];
const ALL_E = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const LL_C = [0, 1, 2, 3];
const LL_E = [0, 1, 2, 3];

export const SUBSETS: Record<string, SubsetSpec> = {
  ll: { cornerPerm: LL_C, cornerOri: LL_C, edgePerm: LL_E, edgeOri: LL_E },
  zbll: { cornerPerm: LL_C, cornerOri: LL_C, edgePerm: LL_E, edgeOri: [] },
  pll: { cornerPerm: LL_C, cornerOri: [], edgePerm: LL_E, edgeOri: [] },
  coll: { cornerPerm: LL_C, cornerOri: LL_C, edgePerm: [], edgeOri: [] },
  lsll: { cornerPerm: [0, 1, 2, 3, 4], cornerOri: [0, 1, 2, 3, 4], edgePerm: [0, 1, 2, 3, 8], edgeOri: [0, 1, 2, 3, 8] },
  f2l: { cornerPerm: ALL_C, cornerOri: ALL_C, edgePerm: [0, 1, 2, 3, 8, 9, 10, 11], edgeOri: [0, 1, 2, 3, 8, 9, 10, 11] },
  edges: { cornerPerm: [], cornerOri: [], edgePerm: ALL_E, edgeOri: ALL_E },
  corners: { cornerPerm: ALL_C, cornerOri: ALL_C, edgePerm: [], edgeOri: [] },
  cmll: { cornerPerm: LL_C, cornerOri: LL_C, edgePerm: [0, 1, 2, 3, 5, 7], edgeOri: [0, 1, 2, 3, 5, 7] },
};

export async function subsetScramble(name: keyof typeof SUBSETS): Promise<string> {
  return scrambleForCubie(randomSubsetCubie(SUBSETS[name]));
}
