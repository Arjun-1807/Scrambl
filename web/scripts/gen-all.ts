// Generates src/data/f2l.json (41 F2L cases with optimal human-friendly algs) and src/data/zbll.json.
// Run: npm run gen -w web   (takes a few minutes)
import { writeFileSync } from "node:fs";
import * as C from "../src/cube/cube.ts";
import { solvePieces, warmup, cornerCoord, edgeCoord } from "../src/cube/f2lsolver.ts";
import { U_POW, canonicalLL } from "../src/cube/llcase.ts";
import { solveCubie } from "../src/cube/solver333.ts";

const which = process.argv[2] ?? "all";
const ID = (): C.Cubie => ({ cp: [0,1,2,3,4,5,6,7], co: Array(8).fill(0), ep: [...Array(12).keys()], eo: Array(12).fill(0) });

function score(alg: string) {
  const mv = alg.split(" ");
  let s = mv.length * 10;
  for (const m of mv) {
    if (m[0] === "F") s += 3; else if (m[0] === "L") s += 7; else if (m[0] === "B") s += 16; else if (m[0] === "D") s += 16;
    if (m.includes("2") && m[0] !== "U") s += 1;
  }
  return s;
}

if (which === "all" || which === "f2l") {
  warmup([0], true);
  const seen = new Map<string, C.Cubie>();
  const cPos = [0, 1, 2, 3, 4], ePos = [0, 1, 2, 3, 8];
  for (const p of cPos) for (let o = 0; o < 3; o++) for (const q of ePos) for (let eo = 0; eo < 2; eo++) {
    if (p === 4 && q === 8 && o === 0 && eo === 0) continue;
    const c = ID();
    let swaps = 0;
    if (p !== 4) { [c.cp[4], c.cp[p]] = [c.cp[p], c.cp[4]]; swaps++; }
    if (q !== 8) { [c.ep[8], c.ep[q]] = [c.ep[q], c.ep[8]]; swaps++; }
    if (swaps === 1) {
      // fix permutation parity using two LL edges that aren't q
      const ll = [0, 1, 2, 3].filter((x) => x !== q);
      [c.ep[ll[0]], c.ep[ll[1]]] = [c.ep[ll[1]], c.ep[ll[0]]];
    }
    c.co[p] = o;
    const fixC = [0, 1, 2, 3].find((x) => x !== p)!;
    c.co[fixC] = (3 - o) % 3;
    c.eo[q] = eo;
    const fixE = [0, 1, 2, 3].find((x) => x !== q)!;
    c.eo[fixE] = eo;
    // canonical by pre-AUF
    let key = "";
    for (const u of U_POW) {
      const d = C.cubieMultiply(c, u);
      const k = `${cornerCoord(d, 4)},${edgeCoord(d, 8)}`;
      if (!key || k < key) key = k;
    }
    if (!seen.has(key)) seen.set(key, c);
  }
  console.log("F2L cases", seen.size);
  const out: any[] = [];
  let n = 0;
  for (const [key, c] of seen) {
    n++;
    const cands = new Set<string>();
    const sets = [["U", "U2", "U'", "R", "R2", "R'"], ["U", "U2", "U'", "R", "R2", "R'", "F", "F2", "F'"], ["U", "U2", "U'", "R", "R2", "R'", "L", "L2", "L'", "F", "F'", "F2"], undefined];
    for (const moves of sets) {
      const r = solvePieces(c, { cross: true, slots: [0, 1, 2, 3], moves, maxSolutions: 6, extraDepth: moves && moves.length === 6 ? 2 : 0, maxDepth: 14 });
      r.solutions.filter((s) => !/^U/.test(s.split(" ").at(-1)!)).forEach((s) => cands.add(s));
    }
    const algs = [...cands].sort((a, b) => score(a) - score(b)).slice(0, 4);
    const cornerInSlot = c.cp.indexOf(4) === 4, edgeInSlot = c.ep.indexOf(8) === 8;
    const group = cornerInSlot && edgeInSlot ? "Pieces in slot" : cornerInSlot ? "Corner in slot" : edgeInSlot ? "Edge in slot" : "Both in top";
    out.push({ key, group, algs });
    process.stdout.write(`\r${n}/${seen.size}`);
  }
  const order = ["Both in top", "Corner in slot", "Edge in slot", "Pieces in slot"];
  out.sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group) || a.algs[0].split(" ").length - b.algs[0].split(" ").length);
  const data = out.map((x, i) => ({ id: String(i + 1), name: `F2L ${i + 1}`, group: x.group, algs: x.algs }));
  writeFileSync("src/data/f2l.json", JSON.stringify(data, null, 1));
  console.log("\nwrote f2l.json");
}

if (which === "all" || which === "zbll") {
  // enumerate LL states with oriented edges and non-oriented corners
  const perms4 = (): number[][] => { const r: number[][] = []; const go = (a: number[], rest: number[]) => { if (!rest.length) r.push(a); rest.forEach((x, i) => go([...a, x], rest.filter((_, j) => j !== i))); }; go([], [0, 1, 2, 3]); return r; };
  const P = perms4();
  const par = (p: number[]) => C.parity(p);
  const seen = new Map<string, C.Cubie>();
  for (const cp of P) for (const ep of P) {
    if (par(cp) !== par(ep)) continue;
    for (let t = 0; t < 27; t++) {
      const co = [t % 3, Math.floor(t / 3) % 3, Math.floor(t / 9) % 3];
      co.push((6 - co[0] - co[1] - co[2]) % 3);
      if (co.every((x) => x === 0)) continue;
      const c = ID();
      c.cp.splice(0, 4, ...cp); c.ep.splice(0, 4, ...ep); c.co.splice(0, 4, ...co);
      const key = canonicalLL(c, "full");
      if (!seen.has(key)) seen.set(key, c);
    }
  }
  console.log("ZBLL cases", seen.size);
  // group by OCLL shape name, then COLL-ish subgroup by corner permutation key
  const ocllNames: Record<string, string> = {};
  const OCLL: [string, string][] = [["T", "r U R' U' r' F R F'"], ["U", "R2 D' R U2 R' D R U2 R"], ["L", "F' r U R' U' r' F R"], ["H", "R U2 R' U' R U R' U' R U' R'"], ["Pi", "R U2 R2 U' R2 U' R2 U2 R"], ["S", "R U R' U R U2 R'"], ["AS", "R U2 R' U' R U' R'"]];
  for (const [name, alg] of OCLL) {
    const c = C.toCubie(C.applyAlg(C.solved(), C.invertAlg(alg)));
    ocllNames[canonicalLL(c, "oll")] = name;
  }
  const out: any[] = [];
  const counter: Record<string, number> = {};
  let n = 0;
  for (const [key, c] of seen) {
    n++;
    const set = ocllNames[canonicalLL(c, "oll")] ?? "?";
    // COLL subgroup = corner state ignoring edges
    const cornersOnly = { ...c, ep: [...Array(12).keys()] };
    let ck = "";
    for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
      const d = C.cubieMultiply(C.cubieMultiply(U_POW[a], cornersOnly), U_POW[b]);
      const k = d.cp.slice(0, 4).join("") + d.co.slice(0, 4).join("");
      if (!ck || k < ck) ck = k;
    }
    const sol = await solveCubie(c);
    counter[set] = (counter[set] ?? 0) + 1;
    out.push({ set, ck, setup: C.invertSeq(C.expandAlg(sol)).join(" "), alg: sol });
    process.stdout.write(`\r${n}/${seen.size}`);
  }
  const setOrder = ["T", "U", "L", "H", "Pi", "S", "AS"];
  out.sort((a, b) => setOrder.indexOf(a.set) - setOrder.indexOf(b.set) || a.ck.localeCompare(b.ck));
  const subIdx: Record<string, string[]> = {};
  const data = out.map((x) => {
    subIdx[x.set] ??= [];
    if (!subIdx[x.set].includes(x.ck)) subIdx[x.set].push(x.ck);
    const sub = subIdx[x.set].indexOf(x.ck) + 1;
    const count = out.filter((y) => y.set === x.set && y.ck === x.ck);
    const idx = count.indexOf(x) + 1;
    return { id: `${x.set}${sub}-${idx}`, name: `${x.set} ${sub}/${idx}`, group: `${x.set} set · corner case ${sub}`, setup: x.setup, algs: [x.alg], generated: true };
  });
  console.log("\n", counter);
  writeFileSync("src/data/zbll.json", JSON.stringify(data));
  console.log("wrote zbll.json");
}
process.exit(0);
