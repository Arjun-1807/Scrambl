import * as C from "../src/cube/cube.ts";
import { trace, pieceOfSticker, stickersOfPiece, EDGE_STICKERS, CORNER_STICKERS } from "../src/bld/bldcore.ts";
import { makeSwapSystem, setupFor, T_PERM, Y_MOD, conjugate } from "../src/bld/exec.ts";
const sibE = (s: number) => stickersOfPiece("edge", pieceOfSticker("edge", s));
const sibC = (s: number) => stickersOfPiece("corner", pieceOfSticker("corner", s));
const E = makeSwapSystem(T_PERM, 5, sibE);
const Co = makeSwapSystem(Y_MOD, 0, sibC);
console.log("OP edge helper", E.helper, "corner helper", Co.helper, "corner fixed", Co.fixed.length);
const missing: string[] = [];
for (const t of EDGE_STICKERS) if (!sibE(5).includes(t) && setupFor(E, t) == null) missing.push("e" + t);
for (const t of CORNER_STICKERS) if (!sibC(0).includes(t) && setupFor(Co, t) == null) missing.push("c" + t);
console.log("missing setups", missing);
const edgesSolved = (s: C.State) => C.EDGE_FACELETS.flat().every((i) => s[i] === i);
const cornersSolved = (s: C.State) => C.CORNER_FACELETS.flat().every((i) => s[i] === i);
let stats = { even: 0, evenOk: 0, odd: 0 };
const residuals = new Map<string, number>();
for (let k = 0; k < 200; k++) {
  const scr = Array.from({ length: 25 }, () => C.FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  let s = C.applyAlg(C.solved(), scr);
  const te = trace(s, "edge", 5, EDGE_STICKERS);
  for (const t of te.targets) s = C.applyAlg(s, conjugate(setupFor(E, t)!, T_PERM));
  const odd = te.targets.length % 2 === 1;
  const tc = trace(s, "corner", 0, CORNER_STICKERS);
  for (const t of tc.targets) s = C.applyAlg(s, conjugate(setupFor(Co, t)!, Y_MOD));
  if (!odd) { stats.even++; if (C.isSolved(s)) stats.evenOk++; }
  else { stats.odd++; const key = Array.from(s).map((v, i) => (v !== i ? `${i}:${v}` : "")).filter(Boolean).join(","); residuals.set(key, (residuals.get(key) ?? 0) + 1); }
}
console.log(stats, "odd residual kinds:", [...residuals.entries()].slice(0, 3));
