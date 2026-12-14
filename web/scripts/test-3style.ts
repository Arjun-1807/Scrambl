import * as C from "../src/cube/cube.ts";
import { trace, EDGE_STICKERS, CORNER_STICKERS } from "../src/bld/bldcore.ts";
import data from "../src/data/bld.json" with { type: "json" };
const D = data as any;
let ok = 0, n = 0;
for (let k = 0; k < 300; k++) {
  const scr = Array.from({ length: 25 }, () => C.FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  let s = C.applyAlg(C.solved(), scr);
  const te = trace(s, "edge", 7, EDGE_STICKERS).targets;
  for (let i = 0; i + 1 < te.length; i += 2) s = C.applyAlg(s, D.comms.edges[`${te[i]}-${te[i + 1]}`]);
  if (te.length % 2) { const t = te[te.length - 1]; const su = D.parity3[t]; s = C.applyAlg(s, su ? `[${su}: ${D.parity3Alg}]` : D.parity3Alg); }
  const tc = trace(s, "corner", 8, CORNER_STICKERS).targets;
  for (let i = 0; i + 1 < tc.length; i += 2) s = C.applyAlg(s, D.comms.corners[`${tc[i]}-${tc[i + 1]}`]);
  n++; if (C.isSolved(s) && tc.length % 2 === 0) ok++; else if (k < 3) console.log("fail", te.length, tc.length);
}
console.log(`3-style: ${ok}/${n} solved`);
