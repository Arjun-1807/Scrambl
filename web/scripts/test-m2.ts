import * as C from "../src/cube/cube.ts";
import { trace, pieceOfSticker, stickersOfPiece, EDGE_STICKERS, CORNER_STICKERS } from "../src/bld/bldcore.ts";
import { makeSwapSystem, setupFor, Y_MOD, conjugate } from "../src/bld/exec.ts";
const sibE = (s: number) => stickersOfPiece("edge", pieceOfSticker("edge", s));
const sibC = (s: number) => stickersOfPiece("corner", pieceOfSticker("corner", s));
const M2 = makeSwapSystem("M2", 28, sibE);
const Co = makeSwapSystem(Y_MOD, 0, sibC);
console.log("M2 helper", M2.helper);
const SPECIAL: Record<number, string> = { 7: "U2 M' U2 M'", 34: "M U2 M U2", 19: "D M' U R2 U' M U R2 U' D' M2", 52: "M2 D U R2 U' M' U R2 U' M D'" };
const MATE: Record<number, number> = { 7: 34, 34: 7, 19: 52, 52: 19 };
const missing: number[] = [];
for (const t of EDGE_STICKERS) if (!sibE(28).includes(t) && !(t in SPECIAL) && setupFor(M2, t, false) == null) missing.push(t);
console.log("missing", missing);
const SETUP46 = "U B' R U' B";
function edgeAlg(t: number, idx: number) {
  if (t === 46) return conjugate(SETUP46, "M2");
  let tt = t;
  if (idx % 2 === 1 && t in MATE) tt = MATE[t];
  if (tt in SPECIAL) return SPECIAL[tt];
  return conjugate(setupFor(M2, tt, false)!, "M2");
}
const residuals = new Map<string, number>();
let ok = 0, n = 0, oddOk = 0, odd = 0;
for (let k = 0; k < 300; k++) {
  const scr = Array.from({ length: 25 }, () => C.FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  let s = C.applyAlg(C.solved(), scr);
  const te = trace(s, "edge", 28, EDGE_STICKERS);
  te.targets.forEach((t, i) => (s = C.applyAlg(s, edgeAlg(t, i))));
  const isOdd = te.targets.length % 2 === 1;
  const PAR = process.argv[2] ?? "";
  if (isOdd && PAR) s = C.applyAlg(s, PAR);
  const tc = trace(s, "corner", 0, CORNER_STICKERS);
  tc.targets.forEach((t) => (s = C.applyAlg(s, conjugate(setupFor(Co, t)!, Y_MOD))));
  if (isOdd) { odd++; if (C.isSolved(s)) oddOk++; else { const key = Array.from(s).map((v, i) => (v !== i ? `${i}:${v}` : "")).filter(Boolean).join(","); residuals.set(key, (residuals.get(key) ?? 0) + 1); } }
  else { n++; if (C.isSolved(s)) ok++; }
}
console.log({ even: n, evenOk: ok, odd, oddOk }, [...residuals.entries()].slice(0, 3));
