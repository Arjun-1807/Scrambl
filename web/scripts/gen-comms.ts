// Generates 3-style commutators for buffers UF (edges) and UFR (corners), plus OP/M2 setup tables.
// Output: src/data/bld.json. Run: node scripts/gen-comms.ts
import { writeFileSync } from "node:fs";
import * as C from "../src/cube/cube.ts";
import { CORNER_STICKERS, EDGE_STICKERS, pieceOfSticker, stickersOfPiece } from "../src/bld/bldcore.ts";
import { makeSwapSystem, setupFor, T_PERM, Y_MOD, JB_PERM, findSetup } from "../src/bld/exec.ts";

type Perm = C.Perm;
const P = (a: string) => C.algPerm(a);
const FACES = ["U", "D", "R", "L", "F", "B"];
const SUF = ["", "'", "2"];
const faceMoves = FACES.flatMap((f) => SUF.map((s) => f + s));
const sliceMoves = ["M", "E", "S"].flatMap((f) => SUF.map((s) => f + s));
const inv = (alg: string) => C.invertSeq(alg.split(" ")).join(" ");
const axisOf = (m: string) => ("UDE".includes(m[0]) ? 0 : "RLM".includes(m[0]) ? 1 : 2);

function moveCost(m: string) {
  const f = m[0];
  let c = 1;
  if (f === "B") c += 0.7;
  else if (f === "L" || f === "F") c += 0.25;
  else if (f === "S" || f === "E") c += 0.5;
  else if (f === "D") c += 0.1;
  if (m.includes("2")) c += 0.1;
  return c;
}
const cost = (alg: string) => (alg ? alg.split(" ").reduce((a, m) => a + moveCost(m), 0) : 0);

function changed(p: Perm) {
  const out: number[] = [];
  for (let i = 0; i < 54; i++) if (p[i] !== i) out.push(i);
  return out;
}

function generate(type: "corner" | "edge", buffer: number) {
  const moves = type === "corner" ? faceMoves : [...faceMoves, ...sliceMoves];
  const parts: string[] = [...moves];
  for (const a of moves)
    for (const b of moves) {
      if (axisOf(a) === axisOf(b)) continue;
      parts.push(`${a} ${b} ${inv(a)}`);
    }
  const partPerm = new Map(parts.map((x) => [x, P(x)]));
  const allowed = new Set(type === "corner" ? CORNER_STICKERS : EDGE_STICKERS);
  const pieceCount = type === "corner" ? 9 : 6;
  // pure 3-cycle cores
  const cores: { alg: string; perm: Perm; cost: number }[] = [];
  for (const A of parts)
    for (const B of parts) {
      const a = partPerm.get(A)!, b = partPerm.get(B)!;
      const p = C.composePerm(C.composePerm(C.composePerm(a, b), C.invertPerm(a)), C.invertPerm(b));
      const ch = changed(p);
      if (ch.length !== pieceCount) continue;
      // all changed stickers must be on pieces of the right type
      const allType = ch.every((i) => (type === "corner" ? C.CORNER_FACELETS.flat() : C.EDGE_FACELETS.flat()).includes(i));
      if (!allType) continue;
      cores.push({ alg: `[${A}, ${B}]`, perm: p, cost: cost(A) * 2 + cost(B) * 2 });
    }
  console.log(type, "cores", cores.length);
  // setups up to 2 moves
  const setups: string[] = [""];
  for (const a of moves) setups.push(a);
  for (const a of moves) for (const b of moves) if (a[0] !== b[0] && !(axisOf(a) === axisOf(b) && a > b)) setups.push(`${a} ${b}`);
  const best = new Map<string, { alg: string; cost: number }>();
  for (const S of setups) {
    const sp = S ? P(S) : C.IDENTITY;
    const spi = C.invertPerm(sp);
    const sc = cost(S) * 2;
    for (const core of cores) {
      // total = S, core, S'. total[i] = spi[core[sp[i]]]
      const b0 = buffer;
      const t1 = spi[core.perm[sp[b0]]];
      if (t1 === b0) continue;
      const t2 = spi[core.perm[sp[t1]]];
      if (!allowed.has(t1) || !allowed.has(t2)) continue;
      // core must actually move the buffer sticker
      const key = `${t1}-${t2}`;
      const c = core.cost + sc;
      const prev = best.get(key);
      if (!prev || c < prev.cost) best.set(key, { alg: S ? `[${S}: ${core.alg}]` : core.alg, cost: c });
    }
  }
  return best;
}

function verify(type: "corner" | "edge", buffer: number, table: Map<string, { alg: string }>) {
  let bad = 0;
  for (const [key, { alg }] of table) {
    const [t1, t2] = key.split("-").map(Number);
    const p = C.algPerm(alg);
    if (p[buffer] !== t1 || p[t1] !== t2 || p[t2] !== buffer) bad++;
    const ch = changed(p).length;
    if (ch !== (type === "corner" ? 9 : 6)) bad++;
  }
  return bad;
}

const corners = generate("corner", 8); // UFR
const edges = generate("edge", 7); // UF
const sib = (type: "corner" | "edge") => (s: number) => stickersOfPiece(type, pieceOfSticker(type, s));
const expectC = 21 * 18, expectE = 22 * 20;
console.log("corner comms", corners.size, "/", expectC, "bad", verify("corner", 8, corners));
console.log("edge comms", edges.size, "/", expectE, "bad", verify("edge", 7, edges));

// OP / M2 setup tables
const opE = makeSwapSystem(T_PERM, 5, sib("edge"));
const opC = makeSwapSystem(Y_MOD, 0, sib("corner"));
const m2 = makeSwapSystem("M2", 28, sib("edge"));
const PARITY3 = "U' R U R' U' R' F R2 U' R' U' R U R' F' U";
const jb = makeSwapSystem(PARITY3, 7, sib("edge"));
const opEdges: Record<number, string> = {}, opCorners: Record<number, string> = {}, m2Edges: Record<number, string> = {};
for (const t of EDGE_STICKERS) {
  if (!sib("edge")(5).includes(t)) opEdges[t] = setupFor(opE, t) ?? "?";
  if (!sib("edge")(28).includes(t)) m2Edges[t] = setupFor(m2, t, false) ?? "";
}
for (const t of CORNER_STICKERS) if (!sib("corner")(0).includes(t)) opCorners[t] = setupFor(opC, t) ?? "?";
m2Edges[46] = "U B' R U' B";
// 3-style parity: single edge target t swapped with UF via setup + Jb perm (also swaps UFR/UBR corners)
const parity3: Record<number, string> = {};
for (const t of EDGE_STICKERS) if (!sib("edge")(7).includes(t)) parity3[t] = setupFor(jb, t) ?? "?";
console.log("OP edge helper", opE.helper, "corner helper", opC.helper, "Jb helper", jb.helper);
console.log("missing", Object.entries({ ...opEdges }).filter(([, v]) => v === "?").length, Object.values(opCorners).filter((v) => v === "?").length, Object.values(parity3).filter((v) => v === "?").length);

const obj = (m: Map<string, { alg: string }>) => Object.fromEntries([...m].map(([k, v]) => [k, v.alg]));
writeFileSync(
  "src/data/bld.json",
  JSON.stringify({ parity3Alg: PARITY3, comms: { corners: obj(corners), edges: obj(edges) }, op: { edges: opEdges, corners: opCorners }, m2: { edges: m2Edges }, parity3 }),
);
console.log("wrote bld.json");
void findSetup; void JB_PERM;
