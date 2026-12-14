// Last-layer case helpers: canonical keys (up to pre/post AUF) and checks.
import { type Cubie, CUBIE_MOVES, cubieMultiply, toCubie, applyAlg, solved, invertAlg } from "./cube.ts";

const U = CUBIE_MOVES[0];
const ID: Cubie = { cp: [0, 1, 2, 3, 4, 5, 6, 7], co: Array(8).fill(0), ep: [...Array(12).keys()], eo: Array(12).fill(0) };
export const U_POW: Cubie[] = [ID, U, cubieMultiply(U, U), cubieMultiply(cubieMultiply(U, U), U)];

export function caseCubie(alg: string): Cubie {
  return toCubie(applyAlg(solved(), invertAlg(alg)));
}

export function f2lSolved(c: Cubie) {
  for (let i = 4; i < 8; i++) if (c.cp[i] !== i || c.co[i]) return false;
  for (let i = 4; i < 12; i++) if (c.ep[i] !== i || c.eo[i]) return false;
  return true;
}

function llKey(c: Cubie, mode: "full" | "oll") {
  if (mode === "oll") return c.co.slice(0, 4).join("") + c.eo.slice(0, 4).join("");
  return [c.cp.slice(0, 4), c.co.slice(0, 4), c.ep.slice(0, 4), c.eo.slice(0, 4)].map((a) => a.join("")).join("|");
}

/** Canonical key of an LL state up to pre-AUF and post-AUF. */
export function canonicalLL(c: Cubie, mode: "full" | "oll" = "full"): string {
  let best = "";
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++) {
      const d = cubieMultiply(cubieMultiply(U_POW[a], c), U_POW[b]);
      const k = llKey(d, mode);
      if (!best || k < best) best = k;
    }
  return best;
}
