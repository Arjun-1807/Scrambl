// Simulates the beginner-method solver on many random states.
import { applyAlg, solved, FACE_MOVES, countMoves } from "../src/cube/cube.ts";
import { beginnerSolve } from "../src/learn/beginner.ts";
const N = Number(process.env.N ?? 2000);
let ok = 0, moves = 0, worst = 0;
const fails: string[] = [];
for (let i = 0; i < N; i++) {
  const scr = Array.from({ length: 25 }, () => FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  const { segments, solved: done } = beginnerSolve(applyAlg(solved(), scr));
  if (done) ok++; else if (fails.length < 3) fails.push(scr);
  const m = segments.reduce((a, s) => a + countMoves(s.alg), 0);
  moves += m; worst = Math.max(worst, m);
}
console.log(`${ok}/${N} solved · avg ${(moves / N).toFixed(0)} moves · worst ${worst}`);
if (fails.length) console.log("fails:", fails);

// per-stage invariants
import { edgeSolved, cornerSolved } from "../src/learn/beginner.ts";
import { normalizeOrientation } from "../src/cube/cube.ts";
let bad = 0;
for (let i = 0; i < N; i++) {
  const scr = Array.from({ length: 25 }, () => FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  const start = applyAlg(solved(), scr);
  const { segments } = beginnerSolve(start);
  let s = start;
  for (let st = 1; st <= 7; st++) {
    for (const seg of segments.filter((x) => x.stage === st)) s = applyAlg(s, seg.alg);
    const n = normalizeOrientation(s).state; // white on top
    const crossOk = [0, 1, 2, 3].every((p) => edgeSolved(n, p));
    const l1 = crossOk && [0, 1, 2, 3].every((p) => cornerSolved(n, p));
    const l2 = l1 && [8, 9, 10, 11].every((p) => edgeSolved(n, p));
    const need = st === 1 ? crossOk : st === 2 ? l1 : l2;
    if (!need) { bad++; console.log("stage", st, "invariant broken", scr); break; }
  }
}
console.log(`stage invariants: ${bad} broken`);
