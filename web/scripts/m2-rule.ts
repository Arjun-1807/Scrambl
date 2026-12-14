import * as C from "../src/cube/cube.ts";
import { trace, pieceOfSticker, stickersOfPiece, EDGE_STICKERS } from "../src/bld/bldcore.ts";
import { makeSwapSystem, setupFor, conjugate, findSetup } from "../src/bld/exec.ts";
const sibE = (s: number) => stickersOfPiece("edge", pieceOfSticker("edge", s));
const M2 = makeSwapSystem("M2", 28, sibE);
const SPECIALS = ["U2 M' U2 M'", "M U2 M U2", "D M' U R2 U' M U R2 U' D' M2", "M2 D U R2 U' M' U R2 U' M D'"];
const SP = [7, 34, 19, 52];
const setup: Record<number, string> = {};
for (const t of EDGE_STICKERS) if (!sibE(28).includes(t) && !SP.includes(t)) setup[t] = setupFor(M2, t, false) ?? "";
// BU (46): needs a longer setup that flips the helper
const hs = sibE(1);
const s46 = findSetup([[46, 1], [1, 46]], M2.fixed.filter((x) => !hs.includes(x)), ["U","U'","U2","D","D'","D2","R","R'","R2","L","L'","L2","F","F'","F2","B","B'","B2"], 6);
console.log("BU setup", s46);
setup[46] = s46 ?? "";
const edgesOk = (s: C.State) => C.EDGE_FACELETS.flat().every((i) => s[i] === i);
// score[t][parity][alg]
const score: Record<string, number> = {};
for (let k = 0; k < 4000; k++) {
  const scr = Array.from({ length: 25 }, () => C.FACE_MOVES[Math.floor(Math.random() * 18)]).join(" ");
  let s = C.applyAlg(C.solved(), scr);
  const te = trace(s, "edge", 28, EDGE_STICKERS);
  const specials = te.targets.map((t, i) => [t, i] as const).filter(([t]) => SP.includes(t));
  if (specials.length !== 1 || te.targets.length % 2) continue;
  const [st, si] = specials[0];
  for (let a = 0; a < 4; a++) {
    let x = s;
    te.targets.forEach((t, i) => (x = C.applyAlg(x, i === si ? SPECIALS[a] : conjugate(setup[t], "M2"))));
    if (edgesOk(x) && [4,13,22,31,40,49].every((c) => x[c] === c)) { const key = `${st}/${si % 2}/${a}`; score[key] = (score[key] ?? 0) + 1; }
  }
}
console.log(score);
console.log(JSON.stringify(setup));
