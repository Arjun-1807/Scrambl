/**
 * Beginner (layer-by-layer) method solver that solves the way a person following the
 * tutorial would: white cross on top, flip, first-layer corners with R U R' U',
 * second-layer edges, yellow cross, yellow edges, corner positions, corner twisting.
 *
 * It inspects the cube by colour in the current frame (rotations included), and picks
 * moves by checking candidates, so every segment is something a human can follow.
 */
import { applyAlg, colorOf, CORNER_FACELETS, EDGE_FACELETS, isSolved, normalizeOrientation, type State } from "../cube/cube.ts";

export const WHITE = 0;
export const YELLOW = 3;

export interface Segment {
  stage: number; // 1..7
  alg: string; // moves (may include rotations)
  note: string;
}

export const STAGES = [
  { n: 1, short: "Cross", title: "White cross" },
  { n: 2, short: "Corners", title: "First layer corners" },
  { n: 3, short: "2nd layer", title: "Second layer edges" },
  { n: 4, short: "Yellow cross", title: "Yellow cross" },
  { n: 5, short: "Yellow edges", title: "Match the yellow edges" },
  { n: 6, short: "Position corners", title: "Put corners in place" },
  { n: 7, short: "Twist corners", title: "Twist the last corners" },
];

export const ALGS = {
  fourMoves: "R U R' U'",
  leftFourMoves: "L' U' L U",
  secondRight: "U R U R' U' y L' U' L U",
  secondLeft: "U' L' U' L U y' R U R' U'",
  yellowCross: "F R U R' U' F'",
  yellowEdges: "R U R' U R U2 R'",
  corners: "U R U' L' U R' U' L",
};

const FACE_NAMES = ["U", "R", "F", "D", "L", "B"];
const COLOR_NAMES = ["white", "red", "green", "yellow", "orange", "blue"];
export const colorName = (c: number) => COLOR_NAMES[c];

const fc = (i: number) => Math.floor(i / 9);
const col = (s: State, i: number) => colorOf(s[i]);
const center = (s: State, f: number) => colorOf(s[f * 9 + 4]);
const stickerOk = (s: State, i: number) => col(s, i) === center(s, fc(i));
export const edgeSolved = (s: State, p: number) => EDGE_FACELETS[p].every((i) => stickerOk(s, i));
export const cornerSolved = (s: State, p: number) => CORNER_FACELETS[p].every((i) => stickerOk(s, i));
const edgeColors = (s: State, p: number) => EDGE_FACELETS[p].map((i) => col(s, i));
const cornerColors = (s: State, p: number) => CORNER_FACELETS[p].map((i) => col(s, i));

const U_EDGES = [0, 1, 2, 3];
const D_EDGES = [4, 5, 6, 7];
const MID_EDGES = [8, 9, 10, 11];
const U_CORNERS = [0, 1, 2, 3];
const D_CORNERS = [4, 5, 6, 7];
const AUF = ["", "U", "U'", "U2"];
const DAUF = ["", "D", "D'", "D2"];
const ROT = ["", "y", "y'", "y2"];

/** Find a piece with the given colour set; returns its position. */
function findEdge(s: State, colors: number[]) {
  for (let p = 0; p < 12; p++) {
    const c = edgeColors(s, p);
    if (colors.every((x) => c.includes(x))) return p;
  }
  return -1;
}
function findCorner(s: State, colors: number[]) {
  for (let p = 0; p < 8; p++) {
    const c = cornerColors(s, p);
    if (colors.every((x) => c.includes(x))) return p;
  }
  return -1;
}

class Run {
  s: State;
  segs: Segment[] = [];
  constructor(s: State) {
    this.s = s;
  }
  do(stage: number, alg: string, note: string) {
    alg = alg.replace(/\s+/g, " ").trim();
    if (!alg) return;
    this.s = applyAlg(this.s, alg);
    this.segs.push({ stage, alg, note });
  }
  /** first candidate alg whose result satisfies pred */
  pick(cands: string[], pred: (s: State) => boolean): string | null {
    for (const c of cands) if (pred(c ? applyAlg(this.s, c) : this.s)) return c;
    return null;
  }
}

const combos = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => `${x} ${y}`.trim()));

// ------------------------------------------------------------------ stage 1: cross (white on top)
function whiteEdgeColors(s: State) {
  // the four non-white colours of the white edges, i.e. the side centres
  return [1, 2, 4, 5].map((f) => center(s, f));
}

function stage1(r: Run) {
  const sides = () => whiteEdgeColors(r.s);
  const solvedTargets = () => sides().filter((c) => edgeSolved(r.s, findEdge(r.s, [WHITE, c])));
  for (let guard = 0; guard < 40; guard++) {
    const done = solvedTargets();
    if (done.length === 4) return;
    const keep = (s: State) => done.every((c) => edgeSolved(s, findEdge(s, [WHITE, c])));
    const todo = sides().filter((c) => !done.includes(c));
    // (a) white edge in the bottom layer with white facing down
    let acted = false;
    for (const c of todo) {
      const p = findEdge(r.s, [WHITE, c]);
      if (D_EDGES.includes(p) && col(r.s, EDGE_FACELETS[p][0]) === WHITE) {
        const alg = r.pick(combos(DAUF, ["F2", "R2", "B2", "L2"]), (s) => keep(s) && edgeSolved(s, findEdge(s, [WHITE, c])));
        if (alg != null) {
          const [d, f] = alg.includes(" ") ? alg.split(" ") : ["", alg];
          r.do(1, alg, `${d ? `Turn the bottom (${d}) so the white-${colorName(c)} edge sits under the ${colorName(c)} centre, then` : `The white-${colorName(c)} edge is already under the ${colorName(c)} centre:`} turn that face twice (${f}) to bring it up next to the white centre.`);
          acted = true;
          break;
        }
      }
    }
    if (acted) continue;
    // (b) white edge in the bottom layer with white on the side: bring it up (it will be flipped)
    for (const c of todo) {
      const p = findEdge(r.s, [WHITE, c]);
      if (D_EDGES.includes(p)) {
        const alg = r.pick(combos(DAUF, ["F2", "R2", "B2", "L2"]), (s) => {
          const q = findEdge(s, [WHITE, c]);
          return keep(s) && U_EDGES.includes(q) && col(s, EDGE_FACELETS[q][1]) === WHITE && center(s, fc(EDGE_FACELETS[q][1])) === c;
        });
        if (alg != null) {
          r.do(1, alg, `The white-${colorName(c)} edge is in the bottom with white facing sideways. Put it under the ${colorName(c)} centre and bring it up; it will be flipped, which we fix next.`);
          acted = true;
          break;
        }
      }
    }
    if (acted) continue;
    // (c) flipped edge in its slot on top: rotate it to the front and flip it
    for (const c of todo) {
      const p = findEdge(r.s, [WHITE, c]);
      if (U_EDGES.includes(p) && col(r.s, EDGE_FACELETS[p][1]) === WHITE && center(r.s, fc(EDGE_FACELETS[p][1])) === c) {
        const rot = r.pick(ROT, (s) => findEdge(s, [WHITE, c]) === 1);
        if (rot) r.do(1, rot, `Turn the whole cube (${rot}) so the flipped white-${colorName(c)} edge is in front.`);
        r.do(1, "F' U L' U'", `Flipped edge: F' U L' U' flips it in place without disturbing the other white edges.`);
        acted = true;
        break;
      }
    }
    if (acted) continue;
    // (d) white edge in the middle layer: drop it to the bottom without disturbing the top
    for (const c of todo) {
      const p = findEdge(r.s, [WHITE, c]);
      if (MID_EDGES.includes(p)) {
        const cands: string[] = [];
        for (const f of ["F", "R", "B", "L"]) for (const t of ["", "'"]) for (const d of ["D", "D'", "D2"]) cands.push(`${f}${t} ${d} ${f}${t === "" ? "'" : ""}`);
        const alg = r.pick(cands, (s) => keep(s) && D_EDGES.includes(findEdge(s, [WHITE, c])));
        if (alg) {
          r.do(1, alg, `The white-${colorName(c)} edge is in the middle layer. Move it down into the bottom (and put the side back), so it can be brought up properly.`);
          acted = true;
          break;
        }
      }
    }
    if (acted) continue;
    // (e) white edge on top but in the wrong place: send it to the bottom
    for (const c of todo) {
      const p = findEdge(r.s, [WHITE, c]);
      if (U_EDGES.includes(p)) {
        const f = FACE_NAMES[fc(EDGE_FACELETS[p][1])];
        r.do(1, `${f}2`, `The white-${colorName(c)} edge is on top but in the wrong spot. ${f}2 sends it to the bottom layer.`);
        break;
      }
    }
  }
}

// ------------------------------------------------------------------ stage 2: first layer corners (white on bottom)
function stage2(r: Run) {
  r.do(2, "z2", "Flip the cube over (z2) so the white cross is on the bottom.");
  const sideCols = () => [1, 2, 4, 5].map((f) => center(r.s, f));
  const allCorners = () => {
    const sc = sideCols(); // R F L B
    return [
      [sc[1], sc[0]],
      [sc[1], sc[2]],
      [sc[3], sc[2]],
      [sc[3], sc[0]],
    ];
  };
  const solvedIn = (s: State) => allCorners().filter(([a, b]) => cornerSolved(s, findCorner(s, [WHITE, a, b]))).length;
  for (let guard = 0; guard < 30; guard++) {
    if (D_CORNERS.every((p) => cornerSolved(r.s, p))) return;
    const before = solvedIn(r.s);
    const todo = allCorners().filter(([a, b]) => !cornerSolved(r.s, findCorner(r.s, [WHITE, a, b])));
    const top = todo.find(([a, b]) => U_CORNERS.includes(findCorner(r.s, [WHITE, a, b])));
    if (top) {
      const [a, b] = top;
      const rot = r.pick(ROT, (s) => [center(s, 1), center(s, 2)].sort().join() === [a, b].sort().join());
      if (rot) r.do(2, rot, `Turn the cube (${rot}) so the ${colorName(a)} and ${colorName(b)} centres are on the front and right: that's where the white-${colorName(a)}-${colorName(b)} corner goes.`);
      const auf = r.pick(AUF, (s) => findCorner(s, [WHITE, a, b]) === 0);
      if (auf) r.do(2, auf, `Turn the top (${auf}) so the corner is right above its spot (top front-right).`);
      let n = 0;
      let st = r.s;
      while (!cornerSolved(st, 4) && n < 6) {
        st = applyAlg(st, ALGS.fourMoves);
        n++;
      }
      r.do(2, Array(n).fill(ALGS.fourMoves).join(" "), n === 1 ? "Do the 4-move sequence R U R' U' once: the corner drops into place." : `Repeat the 4-move sequence R U R' U' until the corner is solved: ${n} times here.`);
      continue;
    }
    // corner stuck in the bottom layer in the wrong place or twisted
    const [a, b] = todo[0];
    const rot = r.pick(ROT, (s) => findCorner(s, [WHITE, a, b]) === 4);
    if (rot) r.do(2, rot, `The white-${colorName(a)}-${colorName(b)} corner is stuck in the bottom. Turn the cube (${rot}) so it's at the front-right.`);
    r.do(2, ALGS.fourMoves, "Do R U R' U' once to bring it up into the top layer.");
    void before;
  }
}

// ------------------------------------------------------------------ stage 3: second layer edges
function stage3(r: Run) {
  const midTargets = () => {
    const sc = [1, 2, 4, 5].map((f) => center(r.s, f)); // R F L B
    return [
      [sc[1], sc[0]],
      [sc[1], sc[2]],
      [sc[3], sc[2]],
      [sc[3], sc[0]],
    ];
  };
  for (let guard = 0; guard < 30; guard++) {
    if (MID_EDGES.every((p) => edgeSolved(r.s, p))) return;
    const todo = midTargets().filter(([a, b]) => !edgeSolved(r.s, findEdge(r.s, [a, b])));
    const top = todo.find(([a, b]) => U_EDGES.includes(findEdge(r.s, [a, b])));
    if (top) {
      // turn the top so the edge's side colour matches its centre, then face it
      const [a, b] = top;
      const cands = combos(AUF, ROT);
      const alg = r.pick(cands, (s) => {
        const q = findEdge(s, [a, b]);
        return q === 1 && col(s, EDGE_FACELETS[1][1]) === center(s, 2);
      });
      if (alg) {
        const [auf, rot] = [AUF.find((x) => alg.startsWith(x) && x) ?? "", ""];
        void auf;
        void rot;
        r.do(3, alg, `Find an edge on top without yellow (${colorName(a)}-${colorName(b)}). Turn the top until its side colour matches a centre, and face that side.`);
      }
      const topCol = col(r.s, EDGE_FACELETS[1][0]);
      if (topCol === center(r.s, 1)) r.do(3, ALGS.secondRight, `Its top colour (${colorName(topCol)}) matches the right centre, so it goes down to the right: U, 4-moves, turn the cube to the right side, left 4-moves.`);
      else r.do(3, ALGS.secondLeft, `Its top colour (${colorName(topCol)}) matches the left centre, so it goes down to the left: U', left 4-moves, turn the cube to the left side, 4-moves.`);
      continue;
    }
    // stuck in the middle layer: pop it out
    const [a, b] = todo[0];
    const rot = r.pick(ROT, (s) => findEdge(s, [a, b]) === 8);
    if (rot) r.do(3, rot, `The ${colorName(a)}-${colorName(b)} edge is stuck in the wrong middle slot. Turn the cube (${rot}) so it's at the front-right.`);
    r.do(3, ALGS.secondRight, "Insert any top edge there with the right-side algorithm. That pushes the stuck edge out to the top layer.");
  }
}

// ------------------------------------------------------------------ stage 4: yellow cross
function stage4(r: Run) {
  const up = (s: State) => U_EDGES.filter((p) => col(s, EDGE_FACELETS[p][0]) === YELLOW);
  for (let guard = 0; guard < 6; guard++) {
    const u = up(r.s);
    if (u.length === 4) return;
    if (u.length === 0) {
      r.do(4, ALGS.yellowCross, "Dot (no yellow edges up): do F R U R' U' F' once. This makes an L shape.");
      continue;
    }
    const line = (u.includes(0) && u.includes(2)) || (u.includes(1) && u.includes(3));
    if (line) {
      const auf = r.pick(AUF, (s) => up(s).includes(0) && up(s).includes(2));
      if (auf) r.do(4, auf, `Line: turn the top (${auf}) so the line goes left-right.`);
      r.do(4, ALGS.yellowCross, "Line held horizontally: F R U R' U' F' finishes the cross.");
    } else {
      const auf = r.pick(AUF, (s) => up(s).includes(2) && up(s).includes(3));
      if (auf) r.do(4, auf, `L shape: turn the top (${auf}) so the L points to the back and left.`);
      r.do(4, ALGS.yellowCross, "L shape at back-left: F R U R' U' F' turns it into a line.");
    }
  }
}

// ------------------------------------------------------------------ stage 5: yellow edges
function stage5(r: Run) {
  const matched = (s: State) => U_EDGES.filter((p) => col(s, EDGE_FACELETS[p][1]) === center(s, fc(EDGE_FACELETS[p][1])));
  for (let guard = 0; guard < 6; guard++) {
    let best = "";
    let bestN = -1;
    for (const a of AUF) {
      const n = matched(a ? applyAlg(r.s, a) : r.s).length;
      if (n > bestN) (bestN = n), (best = a);
    }
    if (bestN === 4) {
      if (best) r.do(5, best, `Turn the top (${best}): all four yellow edges match their centres.`);
      return;
    }
    if (best) r.do(5, best, `Turn the top (${best}) so two edges match their side colours.`);
    const m = matched(r.s);
    const adjacent = m.length === 2 && Math.abs(m[0] - m[1]) !== 2;
    if (adjacent) {
      const rot = r.pick(ROT, (s) => {
        const mm = matched(s);
        return mm.includes(3) && mm.includes(0);
      });
      if (rot) r.do(5, rot, `Turn the cube (${rot}) so the two matching edges are at the back and right.`);
      r.do(5, ALGS.yellowEdges, "Matching edges at back and right: do R U R' U R U2 R'.");
    } else {
      r.do(5, ALGS.yellowEdges, "The matching edges are opposite each other: do R U R' U R U2 R' from any side, then look again.");
    }
  }
}

// ------------------------------------------------------------------ stage 6: corner positions
function stage6(r: Run) {
  const correct = (s: State) =>
    U_CORNERS.filter((p) => {
      const want = CORNER_FACELETS[p].map((i) => center(s, fc(i))).sort().join();
      return cornerColors(s, p).slice().sort().join() === want;
    });
  for (let guard = 0; guard < 6; guard++) {
    const c = correct(r.s);
    if (c.length === 4) return;
    if (c.length >= 1) {
      const rot = r.pick(ROT, (s) => correct(s).includes(0));
      if (rot) r.do(6, rot, `One corner is already in its correct spot (its 3 colours match the centres around it). Turn the cube (${rot}) so it's at the front-right.`);
      r.do(6, ALGS.corners, "With the correct corner at front-right: U R U' L' U R' U' L moves the other three around.");
    } else {
      r.do(6, ALGS.corners, "No corner is in its spot yet: do U R U' L' U R' U' L from any side, then look again.");
    }
  }
}

// ------------------------------------------------------------------ stage 7: twist corners
function stage7(r: Run) {
  const yellowDown = (s: State, p: number) => col(s, CORNER_FACELETS[p][0]) === YELLOW;
  r.do(7, "z2", "Turn the cube over (z2) so yellow is on the bottom. Keep holding it this way until the end of this step.");
  for (let guard = 0; guard < 12; guard++) {
    if (D_CORNERS.every((p) => yellowDown(r.s, p))) break;
    if (!yellowDown(r.s, 4)) {
      let n = 0;
      let st = r.s;
      while (!yellowDown(st, 4) && n < 6) {
        st = applyAlg(st, ALGS.fourMoves);
        n++;
      }
      r.do(7, Array(n).fill(ALGS.fourMoves).join(" "), `Repeat R U R' U' until the front-right bottom corner has yellow on the bottom (${n} times). Always finish full sets of 4 moves, even if the rest of the cube looks messed up.`);
      continue;
    }
    const d = r.pick(["D", "D'", "D2"], (s) => !yellowDown(s, 4));
    if (d) r.do(7, d, `Turn only the bottom layer (${d}) to bring the next unsolved corner to the front-right. Don't turn the whole cube.`);
  }
  const fin = r.pick(DAUF, (s) => isSolved(s));
  if (fin) r.do(7, fin, `Turn the bottom (${fin}) to finish. Solved!`);
}

const STAGE_FNS = [stage1, stage2, stage3, stage4, stage5, stage6, stage7];

/** Run stages from..to (inclusive) on a state in the frame the solver expects for `from`. */
export function solveStages(start: State, from = 1, to = 7): { segments: Segment[]; state: State } {
  const r = new Run(start);
  for (let n = from; n <= to; n++) STAGE_FNS[n - 1](r);
  return { segments: r.segs, state: r.s };
}

export function beginnerSolve(start: State): { segments: Segment[]; solved: boolean } {
  const { segments, state } = solveStages(start, 1, 7);
  return { segments, solved: isSolved(state) };
}

/** Rotation to hold the cube in (from white-top/green-front) at the start of stage n. */
export const stageFrame = (n: number) => (n >= 3 ? "z2" : "");

/**
 * A practice position for stage n: earlier stages solved, this one not.
 * Returns the position in standard orientation (for scrambling), the held position, and the stage's solution.
 */
export function practicePosition(random: State, n: number): { standard: State; held: State; segments: Segment[] } {
  const before = n > 1 ? solveStages(random, 1, n - 1).state : random;
  const standard = normalizeOrientation(before).state;
  const held = stageFrame(n) ? applyAlg(standard, stageFrame(n)) : standard;
  const { segments } = solveStages(held, n, n);
  return { standard, held, segments };
}
