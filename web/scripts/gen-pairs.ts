// Letter-pair image suggestions. Output: src/data/pairwords.json
// 1. hand-picked words from scripts/pairs-curated.txt (always first)
// 2. padded with concrete nouns from scripts/nouns.txt that start with the first letter
//    and have the second letter early in the word. No general-dictionary filler: an
//    empty list is better than abstract words nobody can picture.
import { readFileSync, writeFileSync } from "node:fs";

const curated: Record<string, string[]> = {};
for (const line of readFileSync("scripts/pairs-curated.txt", "utf8").split("\n")) {
  const m = line.match(/^([A-X]{2}):\s*(.*)$/);
  if (m) curated[m[1]] = m[2].split(",").map((w) => w.trim()).filter(Boolean);
}
const nouns = readFileSync("scripts/nouns.txt", "utf8").split(/\s+/).filter(Boolean);
const L = "ABCDEFGHIJKLMNOPQRSTUVWX";
const out: Record<string, string[]> = {};
let empty = 0;
for (const A of L)
  for (const B of L) {
    const a = A.toLowerCase(),
      b = B.toLowerCase();
    const pair = A + B;
    const extra = nouns
      .filter((w) => w[0] === a && w.indexOf(b, 1) > 0 && w.indexOf(b, 1) <= 3)
      .sort((x, y) => x.indexOf(b, 1) - y.indexOf(b, 1) || x.length - y.length);
    const list = [...(curated[pair] ?? [])];
    for (const w of extra) if (!list.some((x) => x.toLowerCase() === w)) list.push(w);
    out[pair] = list.slice(0, 6);
    if (!out[pair].length) empty++;
  }
writeFileSync("src/data/pairwords.json", JSON.stringify(out));
console.log("pairs", Object.keys(out).length, "curated", Object.keys(curated).length, "empty", empty, "AF:", out.AF, "QX:", out.QX);
