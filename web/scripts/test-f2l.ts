import * as C from "../src/cube/cube.ts";
import { warmup, solvePieces, crossSolutions, crossDistance } from "../src/cube/f2lsolver.ts";
import { randomSubsetCubie } from "../src/cube/solver333.ts";
let t = Date.now();
warmup([0], true);
console.log("tables", Date.now() - t, "ms");
// cross
for (let i = 0; i < 3; i++) {
  const c = randomSubsetCubie({ cornerPerm: [0,1,2,3,4,5,6,7], cornerOri: [0,1,2,3,4,5,6,7], edgePerm: [...Array(12).keys()], edgeOri: [...Array(12).keys()] });
  t = Date.now();
  const r = crossSolutions(c, 5);
  const ok = r.solutions.every(s => crossDistance(C.cubieMultiply(c, C.toCubie(C.applyAlg(C.solved(), s)))) === 0);
  console.log("cross", r.optimal, crossDistance(c), r.solutions[0], ok, Date.now() - t, "ms");
}
// F2L FR pair, cross solved, other slots random
for (let i = 0; i < 5; i++) {
  const c = randomSubsetCubie({ cornerPerm: [0,1,2,3,4,5,6,7], cornerOri: [0,1,2,3,4,5,6,7], edgePerm: [0,1,2,3,8,9,10,11], edgeOri: [0,1,2,3,8,9,10,11] });
  t = Date.now();
  const r = solvePieces(c, { cross: true, slots: [0], maxSolutions: 5, extraDepth: 1 });
  console.log("FR", r.optimal, r.solutions.slice(0, 3).join(" | "), Date.now() - t, "ms");
}
// xcross
for (let i = 0; i < 3; i++) {
  const c = randomSubsetCubie({ cornerPerm: [0,1,2,3,4,5,6,7], cornerOri: [0,1,2,3,4,5,6,7], edgePerm: [...Array(12).keys()], edgeOri: [...Array(12).keys()] });
  t = Date.now();
  const r = solvePieces(c, { cross: true, slots: [0], maxSolutions: 3 });
  console.log("xcross", r.optimal, r.solutions[0], Date.now() - t, "ms");
}
