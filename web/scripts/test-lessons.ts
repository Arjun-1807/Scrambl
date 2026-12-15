// Checks every recognition/hold rule the Learn lessons teach against the cube model.
// Run: node --disable-warning=ExperimentalWarning scripts/test-lessons.ts
import { applyAlg, solved, invertAlg, colorOf, CORNER_FACELETS, EDGE_FACELETS, CORNER_NAMES, EDGE_NAMES, type State } from "../src/cube/cube.ts";
import { EO_CASES, OCLL_CASES, CP_CASES, EP_CASES, F2L_BASIC, F2L_SETUP, CROSS_EXAMPLE, type CornerPos } from "../src/learn/lessons/data.ts";
import { AUF, heldCase, edgeFlipState, edgesOriented, cornersOriented, edgePattern, headlightSides, cornersPermuted, solvedUpToAUF, barSides, caseOf, SIDES } from "../src/learn/lessons/analysis.ts";
import { OLL } from "../src/data/oll.ts";
import { PLL } from "../src/data/pll.ts";

let fails = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    fails++;
    console.log("FAIL", msg);
  }
};

// Step 1: each edge pattern, held as described, is oriented by its alg (any corner state)
for (const c of EO_CASES) {
  const s = edgeFlipState([...c.flipped]);
  check(edgePattern(s) === (c.id === "L" ? "L" : c.id), `EO ${c.id}: picture shows ${edgePattern(s)}`);
  check(edgesOriented(applyAlg(s, c.alg)), `EO ${c.id}: ${c.alg} does not orient edges`);
}

// Step 2: OCLL facing tables match the held case, and the alg orients the corners
const CORNER_AT: Record<CornerPos, number[]> = { FL: [6, 18, 38], FR: [8, 9, 20], BR: [2, 45, 11], BL: [0, 36, 47] };
const facing = (i: number) => ["up", "right", "front", "down", "left", "back"][Math.floor(i / 9)];
for (const c of OCLL_CASES) {
  const s = caseOf(c.alg);
  for (const [pos, fs] of Object.entries(CORNER_AT)) {
    const f = facing(fs.find((i) => colorOf(s[i]) === 0)!);
    check(f === c.facing[pos as CornerPos], `OCLL ${c.id}: ${pos} yellow faces ${f}, lesson says ${c.facing[pos as CornerPos]}`);
  }
  check(edgePattern(s) === "cross", `OCLL ${c.id}: edges not a cross`);
  check(cornersOriented(applyAlg(s, c.alg)), `OCLL ${c.id}: alg doesn't orient corners`);
  const oll = OLL.find((o) => o.id === c.oll)!;
  // same case as the numbered OLL (up to AUF)
  const same = AUF.some((u) => AUF.some((v) => { const t = applyAlg(caseOf(oll.algs[0]), `${u}`); return [0, 2, 6, 8, 9, 11, 18, 20, 36, 38, 45, 47].every((i) => (colorOf(applyAlg(s, v)[i]) === 0) === (colorOf(t[i]) === 0)); }));
  check(same, `OCLL ${c.id}: not OLL ${c.oll}`);
}

// "Put the yellow corner at the front-left: front-right's yellow faces you → Sune, otherwise Antisune"
for (const c of OCLL_CASES.filter((x) => x.id === "sune" || x.id === "antisune"))
  for (const u of AUF) {
    const s = caseOf(c.alg, "", u);
    if (colorOf(s[6]) !== 0) continue; // yellow-up corner not at front-left yet
    const frFront = colorOf(s[20]) === 0;
    check(frFront === (c.id === "sune"), `${c.id}: front-right rule fails`);
  }

// Steps 3-4 over every PLL state (all 21 cases x pre/post AUF): the rules always work
const ruleT = CP_CASES[0], ruleY = CP_CASES[1], ruleAa = CP_CASES[2];
let tried = { T: 0, Y: 0, Aa: 0, edges: 0 };
for (const p of PLL)
  for (const a of AUF)
    for (const b of AUF) {
      const s = caseOf(p.algs[0], a, b);
      const hl = headlightSides(s);
      if (hl.length === 4) {
        // corners done: line them up, then the edge rule
        const CORNER_PAIRS = [[47, 45, 49], [11, 9, 13], [18, 20, 22], [36, 38, 40]]; // two corner stickers + centre of each side
        const u = AUF.find((x) => { const t = applyAlg(s, x); return CORNER_PAIRS.every(([q, r, cc]) => colorOf(t[q]) === colorOf(t[cc]) && colorOf(t[r]) === colorOf(t[cc])); })!;
        const t = applyAlg(s, u);
        const bars = barSides(t);
        if (bars.length === 4) continue;
        tried.edges++;
        // pick the rule: Ua/Ub with the bar at the back, H or Z otherwise; try each y-angle (pre-U) the lesson allows
        const ok = EP_CASES.some((r) => AUF.some((y) => {
          const v = applyAlg(t, y);
          const lined = [[47, 45, 49], [11, 9, 13], [18, 20, 22], [36, 38, 40]].every(([q, rr, cc]) => colorOf(v[q]) === colorOf(v[rr]));
          if (!lined) return false;
          const mid: Record<string, number> = { back: 46, right: 10, front: 19, left: 37 };
          const sideOf = (sticker: number) => {
            const col = colorOf(v[sticker]);
            return SIDES.find((d) => colorOf(v[{ back: 45, right: 9, front: 18, left: 36 }[d]]) === col);
          };
          const matches = (Object.keys(r.goes) as (keyof typeof r.goes)[]).every((d) => sideOf(mid[d]) === r.goes[d]);
          return matches && solvedUpToAUF(applyAlg(v, r.alg));
        }));
        check(ok, `edges: no rule matches PLL ${p.id} (${a}|${b})`);
      } else if (hl.length === 1) {
        for (const r of [ruleT, ruleAa]) {
          const target = r.headlights[0];
          const y = AUF.find((x) => headlightSides(applyAlg(s, x))[0] === target)!;
          tried[r.id as "T" | "Aa"]++;
          check(cornersPermuted(applyAlg(applyAlg(s, y), r.alg)), `${r.id}: PLL ${p.id} (${a}|${b}) corners not done`);
        }
      } else if (hl.length === 0) {
        tried.Y++;
        check(cornersPermuted(applyAlg(s, ruleY.alg)), `Y: PLL ${p.id} (${a}|${b}) corners not done`);
      } else check(false, `PLL ${p.id}: ${hl.length} headlight sides (expected 0, 1 or 4)`);
    }

// The pictures (heldCase) show the angle the hold rules describe, and the alg works from there
for (const r of CP_CASES) {
  const s = heldCase(r.alg);
  check(JSON.stringify(headlightSides(s)) === JSON.stringify(r.headlights), `${r.id} picture: headlights ${headlightSides(s)}`);
  check(cornersPermuted(applyAlg(s, r.alg)), `${r.id} picture: alg doesn't fix corners`);
}
for (const r of EP_CASES) {
  const s = heldCase(r.alg);
  const mid: Record<string, number> = { back: 46, right: 10, front: 19, left: 37 };
  const cornerOf: Record<string, number> = { back: 45, right: 9, front: 18, left: 36 };
  const centre: Record<string, number> = { back: 49, right: 13, front: 22, left: 40 };
  check(SIDES.every((d) => colorOf(s[cornerOf[d]]) === colorOf(s[centre[d]])), `${r.id} picture: corners not lined up`);
  for (const d of SIDES) {
    const goes = SIDES.find((x) => colorOf(s[centre[x]]) === colorOf(s[mid[d]]));
    check(goes === r.goes[d], `${r.id} picture: ${d} edge belongs ${goes}, lesson says ${r.goes[d]}`);
  }
  check(solvedUpToAUF(applyAlg(s, r.alg)), `${r.id} picture: alg doesn't solve it`);
}

// F2L demos: piece positions as described; set-up cases reach the named basic case
const W = 0, FC = 2, RC = 4; // frame after z2: white bottom, green front, orange right
function f2lPieces(s: State) {
  const dir = (i: number) => ["up", "right", "front", "down", "left", "back"][Math.floor(i / 9)];
  let corner = "", edge = "";
  CORNER_FACELETS.forEach((fs, k) => {
    if (fs.map((f) => colorOf(s[f])).sort().join() === [W, FC, RC].sort().join()) corner = `${CORNER_NAMES[k]}:${dir(fs.find((f) => colorOf(s[f]) === W)!)}`;
  });
  EDGE_FACELETS.forEach((fs, k) => {
    if (fs.map((f) => colorOf(s[f])).sort().join() === [FC, RC].sort().join()) edge = `${EDGE_NAMES[k]}:${dir(fs.find((f) => colorOf(s[f]) === FC)!)}`;
  });
  return { corner, edge };
}
const f2lState = (alg: string) => applyAlg(solved(), "z2 " + invertAlg(alg));
for (const d of [...F2L_BASIC, ...F2L_SETUP]) {
  const s = f2lState(d.alg);
  const got = f2lPieces(s);
  check(got.corner === `${d.corner.at}:${d.corner.white}`, `F2L ${d.id}: corner is ${got.corner}`);
  check(got.edge === `${d.edge.at}:${d.edge.front}`, `F2L ${d.id}: edge is ${got.edge}`);
  if (d.then) {
    const basic = F2L_BASIC.find((b) => b.id === d.then!.basic)!;
    const mid = f2lPieces(applyAlg(s, d.then.after));
    const want = f2lPieces(f2lState(basic.alg));
    check(mid.corner === want.corner && mid.edge === want.edge, `F2L ${d.id}: after ${d.then.after} got ${JSON.stringify(mid)}, not ${basic.id}`);
    check(d.alg === `${d.then.after} ${basic.alg}`, `F2L ${d.id}: alg is not "${d.then.after}" + "${basic.alg}"`);
  }
}

// Cross example: white cross solved on the bottom after scramble, z2, solution
{
  const s = applyAlg(solved(), `${CROSS_EXAMPLE.scramble} z2 ${CROSS_EXAMPLE.solution}`);
  const ok = [[28, 25, 22], [30, 43, 40], [32, 16, 13], [34, 52, 49]].every(([d, side, centre]) => colorOf(s[d]) === colorOf(s[31]) && colorOf(s[side]) === colorOf(s[centre]));
  check(ok && colorOf(s[31]) === 0, "cross example does not solve the white cross");
}

console.log(`lessons: ${fails ? fails + " FAILED" : "all rules hold"}`, tried);
process.exit(fails ? 1 : 0);
