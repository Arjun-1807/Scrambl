import * as C from "../src/cube/cube.ts";
import { cubieToPattern, scrambleForCubie, randomSubsetCubie, SUBSETS, scrambleForAlg } from "../src/cube/solver333.ts";
import { cube3x3x3 } from "cubing/puzzles";
const kp = await cube3x3x3.kpuzzle();
const alg = "R U F' L2 D B' R2 U' F2 L D' B R' U2";
const mine = await cubieToPattern(C.toCubie(C.applyAlg(C.solved(), alg)));
console.log("pattern match", mine.isIdentical(kp.defaultPattern().applyAlg(alg)));
for (const k of Object.keys(SUBSETS)) {
  const c = randomSubsetCubie(SUBSETS[k]);
  const scr = await scrambleForCubie(c);
  const back = C.toCubie(C.applyAlg(C.solved(), scr));
  console.log(k, JSON.stringify(back) === JSON.stringify(c), scr);
}
const s = await scrambleForAlg("R U R' U' R' F R2 U' R' U' R U R' F'");
const st = C.applyAlg(C.applyAlg(C.solved(), s), "R U R' U' R' F R2 U' R' U' R U R' F'");
console.log("alg scramble solves", C.isSolved(st), s);
process.exit(0);
