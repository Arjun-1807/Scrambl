/** Wrap common triggers in brackets to make algs easier to read and memorise. */
const TRIGGERS = [
  "R U R' U'", "U R U' R'", "R' F R F'", "F R' F' R", "L' U' L U", "U' L' U L", "r U R' U'", "R U2 R'", "R U R'", "R U' R'", "R' U' R", "R' U R", "L' U' L", "L U L'", "L' U L", "L U' L'", "F R U R' U' F'", "R' F R", "F R F'",
].map((t) => t.split(" "));
TRIGGERS.sort((a, b) => b.length - a.length);

export function bracketTriggers(alg: string): string {
  const tokens = alg.replace(/[()]/g, " ").trim().split(/\s+/).filter(Boolean);
  const out: string[] = [];
  let i = 0;
  while (i < tokens.length) {
    const t = TRIGGERS.find((tr) => tr.every((m, k) => tokens[i + k] === m));
    if (t && t.length < tokens.length) {
      out.push(`(${t.join(" ")})`);
      i += t.length;
    } else out.push(tokens[i++]);
  }
  return out.join(" ");
}
