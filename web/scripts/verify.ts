// Verifies all bundled algorithm data. Run: npm test -w web
import { OLL } from "../src/data/oll.ts";
import { PLL } from "../src/data/pll.ts";
import { caseCubie, canonicalLL, f2lSolved } from "../src/cube/llcase.ts";
let fail = 0;
const bad = (m: string) => { fail++; console.log("FAIL", m); };

function checkSet(name: string, cases: { id: string; algs: string[] }[], mode: "full" | "oll", requireOriented: boolean) {
  const seen = new Map<string, string>();
  for (const c of cases) {
    let key0 = "";
    c.algs.forEach((alg, k) => {
      let cc;
      try { cc = caseCubie(alg); } catch (e) { return bad(`${name} ${c.id} parse: ${e}`); }
      if (!f2lSolved(cc)) return bad(`${name} ${c.id} alg ${k} breaks F2L: ${alg}`);
      if (requireOriented && (cc.co.slice(0, 4).some(Boolean) || cc.eo.slice(0, 4).some(Boolean))) bad(`${name} ${c.id} alg ${k} is not orientation-preserving`);
      const key = canonicalLL(cc, mode);
      if (k === 0) key0 = key;
      else if (key !== key0) bad(`${name} ${c.id} alg ${k} solves a different case than alg 0`);
    });
    if (seen.has(key0)) bad(`${name} ${c.id} duplicates ${seen.get(key0)}`);
    seen.set(key0, c.id);
  }
  console.log(`${name}: ${cases.length} cases, ${seen.size} distinct`);
}
checkSet("PLL", PLL, "full", true);
checkSet("OLL", OLL, "oll", false);
console.log(fail ? `${fail} failures` : "all good");
process.exit(fail ? 1 : 0);
