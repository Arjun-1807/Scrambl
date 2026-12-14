// Letter-pair word suggestions from the system dictionary. Output: src/data/pairwords.json
import { readFileSync, writeFileSync, existsSync } from "node:fs";
const file = ["/usr/share/dict/american-english", "/usr/share/dict/words"].find(existsSync)!;
const BLOCK = /^(fuck|shit|cunt|nigg|fag|slut|whore|bitch|dick|cock|pussy|rape|retard|tit|piss|bastard|kike|spic|chink|twat|wank|nazi|porn|anal|anus|semen|penis|vagina|dyke|homo|negro|cum)/;
const words = readFileSync(file, "utf8")
  .split("\n")
  .filter((w) => /^[a-z]{3,9}$/.test(w) && /[aeiouy]/.test(w) && !/^[ivxlcdm]+$/.test(w) && !BLOCK.test(w));
const nouns = readFileSync("scripts/nouns.txt", "utf8").split(/\s+/).filter(Boolean);
const L = "ABCDEFGHIJKLMNOPQRSTUVWX".toLowerCase();
const out: Record<string, string[]> = {};
for (const a of L)
  for (const b of L) {
    const scored: [number, string][] = [];
    for (const w of words) {
      if (w[0] !== a) continue;
      const i = w.indexOf(b, 1);
      if (i < 0 || i > 3) continue;
      // prefer: second letter right after or after a vowel, short words, no plural/verb endings
      let s = i * 3 + Math.abs(w.length - 5);
      if (/(s|ed|ing|ly|es)$/.test(w)) s += 6;
      if (i === 1) s -= 1;
      scored.push([s, w]);
    }
    // curated concrete nouns first (much better memo images)
    for (const w of nouns) {
      if (w[0] !== a) continue;
      const i = w.indexOf(b, 1);
      if (i < 0) continue;
      scored.push([i * 2 - 40 + w.length * 0.5, w]);
    }
    scored.sort((x, y) => x[0] - y[0] || x[1].localeCompare(y[1]));
    let list = [...new Set(scored.map((x) => x[1]))].slice(0, 6);
    if (list.length < 2) {
      const extra = words.filter((w) => w.includes(a) && w.indexOf(b) > w.indexOf(a)).slice(0, 4);
      list = [...list, ...extra];
    }
    out[(a + b).toUpperCase()] = list;
  }
writeFileSync("src/data/pairwords.json", JSON.stringify(out));
console.log("pairs", Object.keys(out).length, "AB:", out.AB, "QX:", out.QX, "XU:", out.XU);
