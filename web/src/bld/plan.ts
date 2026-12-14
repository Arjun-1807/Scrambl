// Builds a verified execution plan (what to do for every letter / pair) for a scrambled state.
import { applyAlg, applyPerm, algPerm, type Perm, type State, EDGE_FACELETS, CORNER_FACELETS } from "../cube/cube.ts";
import { trace, type BldMethod, CORNER_STICKERS, EDGE_STICKERS, pieceOfSticker } from "./bldcore.ts";
import { conjugate, T_PERM, Y_MOD } from "./exec.ts";
import data from "../data/bld.json" with { type: "json" };

const D = data as unknown as {
  parity3Alg: string;
  comms: { corners: Record<string, string>; edges: Record<string, string> };
  op: { edges: Record<string, string>; corners: Record<string, string> };
  m2: { edges: Record<string, string> };
  parity3: Record<string, string>;
};

export const M2_SPECIAL: Record<number, string> = {
  7: "U2 M' U2 M'",
  34: "M U2 M U2",
  19: "D M' U R2 U' M U R2 U' D' M2",
  52: "M2 D U R2 U' M' U R2 U' M D'",
};
const M2_MATE: Record<number, number> = { 7: 34, 34: 7, 19: 52, 52: 19 };
export const M2_PARITY = "D' L2 D M2 D' L2 D";

export interface Step {
  type: "edge" | "corner" | "parity";
  targets: number[]; // sticker positions
  alg: string;
  note?: string;
}

export interface Plan {
  edgeTargets: number[];
  cornerTargets: number[]; // traced after edges (+ parity) so parity is already accounted for
  cornerTargetsInitial: number[];
  steps: Step[];
  parity: boolean;
  verified: boolean;
  twistedEdges: number;
  twistedCorners: number;
}

export function opEdgeAlg(t: number) {
  return conjugate(D.op.edges[t] ?? "", T_PERM);
}
export function opCornerAlg(t: number) {
  return conjugate(D.op.corners[t] ?? "", Y_MOD);
}
export function m2Alg(t: number, index: number) {
  const tt = index % 2 === 1 && t in M2_MATE ? M2_MATE[t] : t;
  if (tt in M2_SPECIAL) return M2_SPECIAL[tt];
  return conjugate(D.m2.edges[tt] ?? "", "M2");
}
const permCache = new Map<string, Perm>();
function commPerm(alg: string) {
  let p = permCache.get(alg);
  if (!p) permCache.set(alg, (p = algPerm(alg)));
  return p;
}
export function comm(type: "edge" | "corner", a: number, b: number): string | undefined {
  return (type === "edge" ? D.comms.edges : D.comms.corners)[`${a}-${b}`];
}
export function parity3Alg(t: number) {
  return conjugate(D.parity3[t] ?? "", D.parity3Alg);
}
export const commTables = D.comms;
export const setupTables = { op: D.op, m2: D.m2 };

const piecesSolved = (s: State, type: "edge" | "corner") => (type === "edge" ? EDGE_FACELETS : CORNER_FACELETS).flat().every((i) => s[i] === i);

function permutations<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  const out: T[][] = [];
  a.forEach((x, i) => permutations([...a.slice(0, i), ...a.slice(i + 1)]).forEach((p) => out.push([x, ...p])));
  return out;
}

/** Pair targets into comms; if some pairs are invalid, reorder the tail (misoriented pieces are traced last). */
function pairUp(state: State, type: "edge" | "corner", targets: number[]): { pairs: [number, number][]; single?: number } | null {
  const tryOrder = (ts: number[]) => {
    const pairs: [number, number][] = [];
    for (let i = 0; i + 1 < ts.length; i += 2) {
      if (!comm(type, ts[i], ts[i + 1])) return null;
      pairs.push([ts[i], ts[i + 1]]);
    }
    return { pairs, single: ts.length % 2 ? ts[ts.length - 1] : undefined };
  };
  const direct = tryOrder(targets);
  if (direct) return direct;
  // find first bad pair; solve the rest by a small search over stickers of the remaining pieces
  let bad = 0;
  for (let i = 0; i + 1 < targets.length; i += 2) if (!comm(type, targets[i], targets[i + 1])) { bad = i; break; }
  const head = direct === null ? (tryOrder(targets.slice(0, bad)) ?? { pairs: [] }).pairs : [];
  let s = state;
  for (const [a, b] of head) s = applyAlg(s, comm(type, a, b)!);
  const tail = targets.slice(bad);
  const facelets = type === "edge" ? EDGE_FACELETS : CORNER_FACELETS;
  const pieces = [...new Set(tail.map((t) => pieceOfSticker(type, t)))];
  const stickers = pieces.flatMap((p) => facelets[p]);
  const maxPairs = Math.ceil(tail.length / 2) + 1;
  const odd = tail.length % 2 === 1;
  const found: [number, number][] = [];
  const wrongCount = (x: State) => facelets.filter((fs) => fs.some((i) => x[i] !== i)).length;
  let single: number | undefined;
  function dfs(x: State, depth: number, stickers: number[]): boolean {
    if (!odd && piecesSolved(x, type)) return true;
    if (odd) {
      for (const t of stickers) {
        // a single remaining target: only buffer piece + one piece wrong, swapping them would fix it
        if (wrongCount(x) <= 2 && x[t] !== t) {
          single = t;
          return true;
        }
      }
    }
    if (depth === 0) return false;
    for (const a of stickers)
      for (const b of stickers) {
        const c = comm(type, a, b);
        if (!c) continue;
        found.push([a, b]);
        if (dfs(applyPerm(x, commPerm(c)), depth - 1, stickers)) return true;
        found.pop();
      }
    return false;
  }
  if (dfs(s, Math.min(maxPairs, 3), stickers)) return { pairs: [...head, ...found], single };
  // misoriented pieces may need a third piece: widen to every sticker (depth 2)
  found.length = 0;
  const all = (type === "edge" ? EDGE_STICKERS : CORNER_STICKERS).filter((x) => pieceOfSticker(type, x) !== pieceOfSticker(type, type === "edge" ? 7 : 8));
  const wide = [...new Set([...stickers, ...all])];
  if (tail.length <= 4 && dfs(s, 2, wide)) return { pairs: [...head, ...found], single };
  void permutations;
  return null;
}

export function buildPlan(scrambled: State, method: BldMethod): Plan {
  let s = scrambled;
  const steps: Step[] = [];
  const edgeTr = trace(s, "edge", method.edgeBuffer, EDGE_STICKERS);
  const cornerInitial = trace(s, "corner", method.cornerBuffer, CORNER_STICKERS);
  const edgeTargets = edgeTr.targets;
  const parity = edgeTargets.length % 2 === 1;

  if (method.id === "op") {
    for (const t of edgeTargets) {
      const alg = opEdgeAlg(t);
      steps.push({ type: "edge", targets: [t], alg });
      s = applyAlg(s, alg);
    }
  } else if (method.id === "m2") {
    edgeTargets.forEach((t, i) => {
      const alg = m2Alg(t, i);
      const special = (i % 2 === 1 && t in M2_MATE) ? "odd position: use the mate's alg" : t in M2_SPECIAL ? "M-slice target" : undefined;
      steps.push({ type: "edge", targets: [t], alg, note: special });
      s = applyAlg(s, alg);
    });
    if (parity) {
      steps.push({ type: "parity", targets: [], alg: M2_PARITY, note: "Odd number of edge targets: parity alg (swaps UB/UL and restores the M-slice)" });
      s = applyAlg(s, M2_PARITY);
    }
  } else {
    const pe = pairUp(s, "edge", edgeTargets);
    if (pe) {
      for (const [a, b] of pe.pairs) {
        const alg = comm("edge", a, b)!;
        steps.push({ type: "edge", targets: [a, b], alg });
        s = applyAlg(s, alg);
      }
      if (pe.single !== undefined) {
        const alg = parity3Alg(pe.single);
        steps.push({ type: "parity", targets: [pe.single], alg, note: "Parity: swap UF with the last edge target (also swaps UFR/UBR; the corner memo below already includes that)" });
        s = applyAlg(s, alg);
      }
    }
  }

  // corners are traced from the state after edges, so parity side effects are folded into the memo
  const cornerTr = trace(s, "corner", method.cornerBuffer, CORNER_STICKERS);
  if (method.id === "3style") {
    const pc = pairUp(s, "corner", cornerTr.targets);
    if (pc)
      for (const [a, b] of pc.pairs) {
        const alg = comm("corner", a, b)!;
        steps.push({ type: "corner", targets: [a, b], alg });
        s = applyAlg(s, alg);
      }
  } else {
    for (const t of cornerTr.targets) {
      const alg = opCornerAlg(t);
      steps.push({ type: "corner", targets: [t], alg });
      s = applyAlg(s, alg);
    }
  }
  const verified = s.every((v, i) => v === i);
  return {
    edgeTargets,
    cornerTargets: cornerTr.targets,
    cornerTargetsInitial: cornerInitial.targets,
    steps,
    parity,
    verified,
    twistedEdges: edgeTr.inPlaceTwisted.length,
    twistedCorners: cornerInitial.inPlaceTwisted.length,
  };
}

export { pieceOfSticker };
