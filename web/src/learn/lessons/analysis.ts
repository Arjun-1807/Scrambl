// Pure helpers for the lessons: build example states and read off what a solver sees
// (headlights, bars, which edges are oriented). Kept free of React so scripts/test-lessons.ts
// can check every recognition rule the lessons teach.
import { applyAlg, solved, invertAlg, colorOf, fromCubie, toCubie, type State, type Cubie } from "../../cube/cube.ts";

export const AUF = ["", "U", "U2", "U'"];

/** Facelet indices of the U-layer side stickers, left to right as seen from the front of each side. */
export const SIDE_STICKERS = {
  front: [18, 19, 20],
  right: [9, 10, 11],
  back: [45, 46, 47],
  left: [36, 37, 38],
} as const;
export type Side = keyof typeof SIDE_STICKERS;
export const SIDES: Side[] = ["front", "right", "back", "left"];

/** The state a solver looks at before doing `alg` (optionally with the top turned before/after). */
export function caseOf(alg: string, pre = "", post = ""): State {
  return applyAlg(solved(), `${pre} ${invertAlg(alg)} ${post}`);
}

/**
 * The case as you'd hold it to do `alg` straight away, picking the top-layer angle with the fewest
 * pieces out of place (standard PLL diagrams). Only the final AUF differs between the candidates.
 */
export function heldCase(alg: string): State {
  let best = caseOf(alg), bestN = 99;
  for (const pre of AUF) {
    const s = caseOf(alg, pre);
    const c = toCubie(s);
    const n = [0, 1, 2, 3].filter((i) => c.cp[i] !== i).length + [0, 1, 2, 3].filter((i) => c.ep[i] !== i).length;
    if (n < bestN) [best, bestN] = [s, n];
  }
  return best;
}

const ID = (): Cubie => ({ cp: [0, 1, 2, 3, 4, 5, 6, 7], co: Array(8).fill(0), ep: [...Array(12).keys()], eo: Array(12).fill(0) });

/** Last layer with only the given U edges flipped (UR=0, UF=1, UL=2, UB=3). */
export function edgeFlipState(flipped: number[]): State {
  const c = ID();
  flipped.forEach((e) => (c.eo[e] = 1));
  return fromCubie(c);
}

/** Grey out the U-layer corners of a state (for edge-only pictures): give them a non-top sticker. */
export function hideCorners(s: State): State {
  const t = Uint8Array.from(s);
  for (const i of [0, 2, 6, 8, 9, 11, 18, 20, 36, 38, 45, 47]) t[i] = 13; // any sticker that isn't the top colour
  return t;
}

export const topColor = (s: State) => colorOf(s[4]);
export const edgesOriented = (s: State) => [1, 3, 5, 7].every((i) => colorOf(s[i]) === topColor(s));
export const cornersOriented = (s: State) => [0, 2, 6, 8].every((i) => colorOf(s[i]) === topColor(s));

/** Top-layer edges showing the top colour: "dot" | "L" | "line" | "cross". */
export function edgePattern(s: State): "dot" | "L" | "line" | "cross" {
  const up = [1, 3, 5, 7].map((i) => colorOf(s[i]) === topColor(s)); // back, left, right, front
  const n = up.filter(Boolean).length;
  if (n === 4) return "cross";
  if (n === 0) return "dot";
  return (up[0] && up[3]) || (up[1] && up[2]) ? "line" : "L";
}

/** Number of top corners with the top colour facing up. */
export const cornersUp = (s: State) => [0, 2, 6, 8].filter((i) => colorOf(s[i]) === topColor(s)).length;

export type SideLook = "bar" | "headlights" | "block-left" | "block-right" | "none";
/** What one side of the top layer looks like (3 stickers). */
export function sideLook(s: State, side: Side): SideLook {
  const [a, b, c] = SIDE_STICKERS[side].map((i) => colorOf(s[i]));
  if (a === b && b === c) return "bar";
  if (a === c) return "headlights";
  if (a === b) return "block-left";
  if (b === c) return "block-right";
  return "none";
}

/** Sides whose two corner stickers match (a solved bar counts too). */
export const headlightSides = (s: State) => SIDES.filter((d) => ["bar", "headlights"].includes(sideLook(s, d)));
export const barSides = (s: State) => SIDES.filter((d) => sideLook(s, d) === "bar");

/** Is the last layer solved up to a final U turn? */
export function solvedUpToAUF(s: State): boolean {
  const ref = solved().join();
  return AUF.some((u) => applyAlg(s, u).join() === ref);
}

/** Are the top corners solved relative to each other (all four sides show headlights)? */
export const cornersPermuted = (s: State) => headlightSides(s).length === 4;

export const LOOK_TEXT: Record<SideLook, string> = {
  bar: "solved bar",
  headlights: "headlights",
  "block-left": "2-block on the left",
  "block-right": "2-block on the right",
  none: "no match",
};
