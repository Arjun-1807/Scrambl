/**
 * Fingertrick engine: turns an alg into one or more ways to perform it.
 *
 * Model: each hand has a wrist state. Right hand: 0 = home grip (thumb on F, fingers on B),
 * +1 = after R (thumb rotated up), -1 = after R' (thumb rotated down). Left hand mirrored via L/L'.
 * Each move has a list of techniques with the wrist state(s) they need and a cost.
 * A small beam search (DP over grip states) finds the cheapest sequences, including regrips.
 * These are heuristics modelled on common speedsolving technique, not the only right answer.
 */
import { expandAlg } from "../cube/cube.ts";

export type Hand = "R" | "L" | "both" | "rot";
export interface Technique {
  code: string; // short label, e.g. "RI" = right index
  text: string; // description
  hand: Hand;
  need?: { r?: number[]; l?: number[] }; // allowed wrist states before the move
  set?: { r?: number; l?: number }; // wrist state after (absolute)
  dr?: number; // wrist delta (right)
  dl?: number; // wrist delta (left)
  reset?: boolean; // both hands back to home (rotations)
  cost: number;
}
export interface Step {
  move: string;
  tech: Technique;
  regrip?: string; // regrip done just before this move
}
export interface Variant {
  steps: Step[];
  start: { r: number; l: number };
  cost: number;
  regrips: number;
  label: string;
}

const W = [-1, 0, 1];
const any = W;

function base(move: string): { face: string; amt: "" | "'" | "2"; wide: boolean } {
  const m = /^([A-Za-z])(w?)(['2]?)'?$/.exec(move);
  if (!m) return { face: move, amt: "", wide: false };
  const wide = m[2] === "w" || (m[1] >= "a" && m[1] <= "z" && "rludfb".includes(m[1]));
  return { face: wide && m[2] !== "w" ? m[1].toUpperCase() : m[1], amt: (m[3] as "" | "'" | "2") || "", wide };
}

/** Techniques for one move. */
export function techniques(move: string): Technique[] {
  const { face, amt, wide } = base(move);
  const w = wide ? " (wide: grab two layers)" : "";
  switch (face) {
    case "R":
      if (amt === "") return [{ code: "RW↑", text: "Right wrist turn up" + w, hand: "R", dr: 1, cost: 1 }];
      if (amt === "'") return [{ code: "RW↓", text: "Right wrist turn down" + w, hand: "R", dr: -1, cost: 1 }];
      return [
        { code: "RW2", text: "Right wrist double turn up" + w, hand: "R", need: { r: [-1] }, set: { r: 1 }, cost: 1.3 },
        { code: "RW2", text: "Right wrist double turn down" + w, hand: "R", need: { r: [1] }, set: { r: -1 }, cost: 1.3 },
        { code: "RW2", text: "Right wrist double turn from home, regrip after" + w, hand: "R", need: { r: [0] }, set: { r: 0 }, cost: 1.7 },
      ];
    case "L":
      if (amt === "'") return [{ code: "LW↑", text: "Left wrist turn up" + w, hand: "L", dl: 1, cost: 1.05 }];
      if (amt === "") return [{ code: "LW↓", text: "Left wrist turn down" + w, hand: "L", dl: -1, cost: 1.05 }];
      return [
        { code: "LW2", text: "Left wrist double turn" + w, hand: "L", need: { l: [-1] }, set: { l: 1 }, cost: 1.35 },
        { code: "LW2", text: "Left wrist double turn" + w, hand: "L", need: { l: [1] }, set: { l: -1 }, cost: 1.35 },
        { code: "LW2", text: "Left wrist double turn from home, regrip after" + w, hand: "L", need: { l: [0] }, set: { l: 0 }, cost: 1.75 },
      ];
    case "U":
      if (amt === "")
        return [
          { code: "RI", text: "Right index flick: push the front-right of U to the left", hand: "R", need: { r: [0, 1] }, cost: 1 },
          { code: "RI", text: "Right index flick with the wrist still turned down", hand: "R", need: { r: [-1] }, cost: 1.5 },
          { code: "LI←", text: "Left index pull: pull the back-left of U toward you", hand: "L", need: { l: [0] }, cost: 1.6 },
        ];
      if (amt === "'")
        return [
          { code: "LI", text: "Left index flick: push the front-left of U to the right", hand: "L", need: { l: [0, 1] }, cost: 1 },
          { code: "RI←", text: "Right index pull: pull the back-right of U toward you", hand: "R", need: { r: [0, 1] }, cost: 1.5 },
        ];
      return [
        { code: "RI+RM", text: "Right index + middle double flick", hand: "R", need: { r: [0, 1] }, cost: 1.2 },
        { code: "LI+LM", text: "Left index + middle double flick", hand: "L", need: { l: [0, 1] }, cost: 1.25 },
      ];
    case "D":
      if (amt === "")
        return [
          { code: "LR", text: "Left ring finger pushes the bottom layer from the back-left", hand: "L", need: { l: [0] }, cost: 1.25 },
          { code: "RT", text: "Right thumb/ring pulls the bottom layer (less common)", hand: "R", need: { r: [0] }, cost: 1.6 },
        ];
      if (amt === "'")
        return [
          { code: "RR", text: "Right ring finger pushes the bottom layer from the back-right", hand: "R", need: { r: [0] }, cost: 1.25 },
          { code: "LT", text: "Left thumb/ring pulls the bottom layer (less common)", hand: "L", need: { l: [0] }, cost: 1.6 },
        ];
      return [
        { code: "LR×2", text: "Left ring finger double push (ring then pinky)", hand: "L", need: { l: [0] }, cost: 1.6 },
        { code: "RR×2", text: "Right ring finger double push (ring then pinky)", hand: "R", need: { r: [0] }, cost: 1.62 },
      ];
    case "F":
      if (amt === "")
        return [
          { code: "RI↓", text: "Right index pushes the right side of F down (thumb under the cube, after R')", hand: "R", need: { r: [-1] }, cost: 1.05 },
          { code: "RT←", text: "Right thumb pushes the bottom of F to the left", hand: "R", need: { r: [0] }, cost: 1.3 },
          { code: "LI→", text: "Left index pushes the top of F to the right", hand: "L", need: { l: [0] }, cost: 1.6 },
        ];
      if (amt === "'")
        return [
          { code: "RT↑", text: "Right thumb pushes the right side of F up", hand: "R", need: { r: [0] }, cost: 1.2 },
          { code: "RI←", text: "Right index pulls the top of F to the left (wrist down)", hand: "R", need: { r: [-1] }, cost: 1.35 },
          { code: "LT↓", text: "Left thumb pushes the left side of F down", hand: "L", need: { l: [0] }, cost: 1.5 },
        ];
      return [
        { code: "RI×2", text: "Right index double push", hand: "R", need: { r: [-1, 0] }, cost: 1.7 },
        { code: "LT+RT", text: "Thumbs: push with one, finish with the other", hand: "both", need: { r: [0], l: [0] }, cost: 1.9 },
      ];
    case "B":
      if (amt === "")
        return [
          { code: "LR", text: "Left ring finger pushes the back layer", hand: "L", need: { l: [0] }, cost: 1.7 },
          { code: "RI", text: "Right index pulls the top of the back layer", hand: "R", need: { r: [0] }, cost: 1.9 },
        ];
      if (amt === "'")
        return [
          { code: "RR", text: "Right ring finger pushes the back layer", hand: "R", need: { r: [0] }, cost: 1.7 },
          { code: "LI", text: "Left index pulls the top of the back layer", hand: "L", need: { l: [0] }, cost: 1.9 },
        ];
      return [{ code: "R×2", text: "Right ring double push (or regrip and rotate)", hand: "R", need: { r: [0] }, cost: 2.2 }];
    case "M":
      if (amt === "'")
        return [
          { code: "LR", text: "Left ring finger pushes the back of the M slice down", hand: "L", need: { l: [0] }, cost: 1.1 },
          { code: "RR", text: "Right ring finger pushes the back of the M slice down", hand: "R", need: { r: [0] }, cost: 1.4 },
        ];
      if (amt === "")
        return [
          { code: "LI", text: "Left index pulls the top of the M slice toward you", hand: "L", need: { l: [0] }, cost: 1.2 },
          { code: "LR↑", text: "Left ring finger pushes the back of the M slice up", hand: "L", need: { l: [0] }, cost: 1.35 },
        ];
      return [
        { code: "LR×2", text: "Left ring finger double flick (ring then middle)", hand: "L", need: { l: [0] }, cost: 1.35 },
        { code: "LR+RR", text: "Left ring then right ring finger", hand: "both", need: { l: [0], r: [0] }, cost: 1.5 },
      ];
    case "S":
    case "E":
      return [{ code: "2H", text: `Slice ${face}: hold outer layers, push the middle with the free fingers`, hand: "both", reset: true, cost: 2.1 }];
    case "x":
    case "y":
    case "z":
      return [{ code: "ROT", text: `Cube rotation ${move} (regrip both hands)`, hand: "rot", reset: true, cost: face === "x" ? 1 : face === "y" ? 1.2 : 1.4 }];
  }
  return [{ code: "?", text: "Turn with both hands", hand: "both", reset: true, cost: 2.5 }];
}

const HAND_NAME = { r: "right", l: "left" };
const REGRIP_COST = 1.4;
const START_COST = 0.25;

interface Path {
  steps: Step[];
  cost: number;
  regrips: number;
  start: { r: number; l: number };
}

/** Up to `max` distinct ways to execute the alg, cheapest first. */
export function fingertricks(alg: string, max = 3): Variant[] {
  let moves: string[];
  try {
    moves = expandAlg(alg);
  } catch {
    return [];
  }
  const K = 6;
  let frontier = new Map<string, Path[]>();
  for (const r of W)
    for (const l of [0]) {
      const c = (r ? START_COST : 0) + (l ? START_COST : 0);
      frontier.set(`${r},${l}`, [{ steps: [], cost: c, regrips: 0, start: { r, l } }]);
    }
  for (const mv of moves) {
    const next = new Map<string, Path[]>();
    const push = (r: number, l: number, p: Path) => {
      const key = `${r},${l}`;
      const arr = next.get(key) ?? [];
      arr.push(p);
      next.set(key, arr);
    };
    for (const [key, paths] of frontier) {
      const [r0, l0] = key.split(",").map(Number);
      for (const t of techniques(mv)) {
        // try without regrip, regrip right, regrip left
        const opts: [number, number, string | undefined, number][] = [[r0, l0, undefined, 0]];
        const first = paths[0]?.steps.length === 0;
        if (first) {
          /* no regrip before the first move: choose the start grip instead */
        } else if (r0 !== 0) opts.push([0, l0, `regrip ${HAND_NAME.r} hand to home grip`, REGRIP_COST]);
        if (!first && l0 !== 0) opts.push([r0, 0, `regrip ${HAND_NAME.l} hand to home grip`, REGRIP_COST]);
        for (const [r, l, regrip, rc] of opts) {
          if (t.need?.r && !t.need.r.includes(r)) continue;
          if (t.need?.l && !t.need.l.includes(l)) continue;
          let nr = r,
            nl = l;
          if (t.reset) (nr = 0), (nl = 0);
          if (t.dr) nr = r + t.dr;
          if (t.dl) nl = l + t.dl;
          if (t.set?.r !== undefined) nr = t.set.r;
          if (t.set?.l !== undefined) nl = t.set.l;
          if (nr < -1 || nr > 1 || nl < -1 || nl > 1) continue;
          for (const p of paths) {
            // small penalty for switching hands on consecutive single-finger moves is not modelled; keep it simple
            push(nr, nl, { steps: [...p.steps, { move: mv, tech: t, regrip }], cost: p.cost + t.cost + rc, regrips: p.regrips + (regrip ? 1 : 0), start: p.start });
          }
        }
      }
    }
    for (const [k, arr] of next) {
      arr.sort((a, b) => a.cost - b.cost);
      // keep diverse: dedupe by technique signature
      const seen = new Set<string>();
      const kept: Path[] = [];
      for (const p of arr) {
        const sig = p.steps.map((s) => s.tech.code + (s.regrip ? "*" : "")).join(" ") + `|${p.start.r},${p.start.l}`;
        if (seen.has(sig)) continue;
        seen.add(sig);
        kept.push(p);
        if (kept.length >= K) break;
      }
      next.set(k, kept);
    }
    frontier = next;
  }
  const all = [...frontier.values()].flat().sort((a, b) => a.cost - b.cost);
  const out: Variant[] = [];
  const seen = new Set<string>();
  for (const p of all) {
    const sig = p.steps.map((s) => s.tech.code).join(" ");
    if (seen.has(sig)) continue;
    // skip variants that differ only trivially from an already chosen one (≤1 step different)
    if (out.some((o) => diffCount(o.steps, p.steps) < 2 && moves.length > 3)) continue;
    seen.add(sig);
    out.push({ ...p, label: "" });
    if (out.length >= max) break;
  }
  out.forEach((v, i) => (v.label = i === 0 ? "Recommended" : v.regrips < out[0].regrips ? "Fewer regrips" : `Alternative ${i}`));
  return out;
}

function diffCount(a: Step[], b: Step[]) {
  let d = 0;
  for (let i = 0; i < a.length; i++) if (a[i].tech.code !== b[i]?.tech.code) d++;
  return d;
}

export function gripText(g: { r: number; l: number }) {
  const parts: string[] = [];
  parts.push(g.r === 0 ? "right hand home grip" : g.r === 1 ? "right wrist pre-turned up (as if after R)" : "right wrist pre-turned down (thumb under, as if after R')");
  if (g.l !== 0) parts.push(g.l === 1 ? "left wrist pre-turned up (as if after L')" : "left wrist pre-turned down (as if after L)");
  else parts.push("left hand home grip");
  return parts.join(", ");
}

/** Simple ergonomics score 0-100 (higher = smoother) for comparing algs. */
export function ergonomics(alg: string): { score: number; tps: number; regrips: number } | null {
  const v = fingertricks(alg, 1)[0];
  if (!v) return null;
  const n = v.steps.length || 1;
  const avg = v.cost / n;
  const score = Math.max(0, Math.min(100, Math.round(100 - (avg - 1) * 90)));
  return { score, tps: n, regrips: v.regrips };
}

/** Core technique lessons. */
export const LESSONS: { id: string; title: string; moves: string; body: string; drill: string; tips: string[] }[] = [
  {
    id: "grip",
    title: "Home grip",
    moves: "—",
    body: "Hold the cube with both thumbs on the front face (around the F centre / bottom edge), index fingers resting on top of the cube near the front corners (UFR / UFL), the other fingers on the back. Hold lightly with the fingertips, not the palms. Most algs start from here.",
    drill: "R U R' U'",
    tips: ["Wrists relaxed, elbows down.", "Your right thumb sits on the front-bottom so R turns are a pure wrist motion."],
  },
  {
    id: "rwrist",
    title: "R and R' (wrist turns)",
    moves: "R R'",
    body: "Turn the right layer by rotating the wrist, not by pushing with fingers. R tilts the wrist away from you, R' brings it back. Keep the thumb on the front so the hand moves with the layer.",
    drill: "R U R' U' R U R' U'",
    tips: ["Wrist R2 from a pre-turned grip (start after R') is a single smooth motion.", "Don't let go of the cube with the right hand during wrist turns."],
  },
  {
    id: "uflick",
    title: "U (right index flick)",
    moves: "U",
    body: "Flick the top layer with the tip of the right index finger, pushing the top-right-back corner to the left. It works from home grip and also right after R (the hand is still tilted), which is why R U R' U' flows.",
    drill: "R U R' U R U2 R'",
    tips: ["The finger returns immediately to its spot.", "Use the fingertip, not the whole finger."],
  },
  {
    id: "uprime",
    title: "U' (left index flick)",
    moves: "U'",
    body: "Mirror of U: the left index finger flicks the top-left-back corner to the right. Alternative: right thumb push from the front, useful when the left hand is busy.",
    drill: "L' U' L U L' U' L U",
    tips: ["In R U R' U', the last U' is the left index: both hands share the work."],
  },
  {
    id: "u2",
    title: "U2 (double flick)",
    moves: "U2",
    body: "Flick with the right index, then immediately the right middle finger in one motion (or left index + middle). Choose the hand that is free and will set up the next move.",
    drill: "R U2 R' U' R U' R'",
    tips: ["Left-hand U2 is great when the next move is R.", "Right-hand U2 is great when the next move is R'."],
  },
  {
    id: "f",
    title: "F and F'",
    moves: "F F'",
    body: "F: after R' (right thumb under the cube) push the right side of F down with the right index, or from home grip push the bottom of F to the left with the right thumb. F': from home grip push the right side of F up with the right thumb.",
    drill: "R' F R F'",
    tips: ["The sledgehammer R' F R F' should feel like one motion.", "F R U R' U' F' uses a right-thumb F' at the end."],
  },
  {
    id: "d",
    title: "D and D'",
    moves: "D D'",
    body: "D with the left ring finger, D' with the right ring finger: the finger sits on the back of the bottom layer and pushes it. Thumbs on the front hold the rest of the cube.",
    drill: "R U R' D R U' R' D'",
    tips: ["Keep D turns small and fast; they are common in commutators and Gperms."],
  },
  {
    id: "m",
    title: "M and M' (slice)",
    moves: "M M'",
    body: "M': push the back of the M slice down with the left ring finger (some use the right). M: pull the top of the slice toward you with the left index, or push the back of the slice up with the ring finger. Hold R and L firmly with the thumbs and the other fingers.",
    drill: "M' U M' U M' U M' U",
    tips: ["U-perm and H-perm with M slices are the best practice.", "Grip the R and L layers firmly so only the slice moves."],
  },
  {
    id: "regrip",
    title: "Regrips",
    moves: "—",
    body: "A regrip is any time a hand releases and re-grabs the cube. Good algs need few. Plan them: do a regrip during a move of the other hand (for example the right hand regrips while the left index does U').",
    drill: "R U R' U' R' F R2 U' R' U' R U R' F'",
    tips: ["The fingertrick view marks every regrip.", "Starting from a pre-turned grip (e.g. thumb under the cube) can remove a regrip entirely."],
  },
];

/** Common triggers to drill. */
export const TRIGGERS: { name: string; alg: string }[] = [
  { name: "Sexy move", alg: "R U R' U'" },
  { name: "Reverse sexy", alg: "U R U' R'" },
  { name: "Sledgehammer", alg: "R' F R F'" },
  { name: "Hedgeslammer", alg: "F R' F' R" },
  { name: "Sune", alg: "R U R' U R U2 R'" },
  { name: "Antisune", alg: "R U2 R' U' R U' R'" },
  { name: "Left sexy", alg: "L' U' L U" },
  { name: "Wide sexy", alg: "r U R' U'" },
  { name: "Sexy x6 (endurance)", alg: "(R U R' U')6" },
  { name: "T-perm", alg: "R U R' U' R' F R2 U' R' U' R U R' F'" },
  { name: "U-perm (M)", alg: "M2 U M U2 M' U M2" },
  { name: "H-perm (M)", alg: "M2 U M2 U2 M2 U M2" },
];
