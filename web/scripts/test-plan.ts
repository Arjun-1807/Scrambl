import * as C from "../src/cube/cube.ts";
import { METHODS } from "../src/bld/bldcore.ts";
import { buildPlan } from "../src/bld/plan.ts";
for (const m of METHODS) {
  let ok = 0; const N = Number(process.env.N ?? 400);
  for (let k = 0; k < N; k++) {
    const scr = Array.from({ length: 25 }, () => C.FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
    const p = buildPlan(C.applyAlg(C.solved(), scr), m);
    if (p.verified) ok++; else if (process.argv[2]) console.log(m.id, scr, p.edgeTargets, p.cornerTargets);
  }
  console.log(m.id, `${ok}/${N} verified`);
}
