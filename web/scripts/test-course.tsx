// Builds every course lesson and test, and checks the questions and the streak rules.
// Run: npm run test:course   (bundled with esbuild because the content is JSX)
import { UNITS, LESSONS, LEVELS } from "../src/course/content";
import type { Step } from "../src/course/types";
import { streakOf, addDays, type Activity } from "../src/lib/activity";
import { edgePattern } from "../src/learn/lessons/analysis";
import { applyAlg, isSolved, solved } from "../src/cube/cube";

let fails = 0;
const check = (ok: boolean, msg: string) => {
  if (!ok) {
    fails++;
    console.error("FAIL", msg);
  }
};
const key = (o: Step extends never ? never : unknown) => (typeof o === "string" ? o : (o as { key: string }).key);
const SHAPE: Record<string, string> = { dot: "Dot", L: "L shape", line: "Line", cross: "Cross" };

function checkSteps(where: string, steps: Step[]) {
  check(steps.length > 0, `${where}: no steps`);
  steps.forEach((s, i) => {
    const at = `${where} step ${i + 1}`;
    if (s.t !== "choice") return;
    const keys = s.opts.map(key);
    check(keys.length >= 2, `${at}: fewer than 2 options`);
    check(new Set(keys).size === keys.length, `${at}: duplicate options ${JSON.stringify(keys)}`);
    // "Which move is this?" must show the move that is the answer ("Which moves undo …?" shows the move to undo)
    if (s.visual?.kind === "move" && typeof s.q === "string" && /^Which (move|algorithm|is)\b.* this\?$/.test(s.q)) {
      const ans = String(s.opts[0]).split(" ")[0];
      const shown = s.visual.alg.trim();
      check(shown === String(s.opts[0]) || shown === ans, `${at}: shows "${shown}" but answer is "${s.opts[0]}"`);
    }
    if (s.visual?.kind === "move" && typeof s.q === "string" && /undo/.test(s.q)) {
      check(isSolved(applyAlg(solved(), `${s.visual.alg} ${s.opts[0]}`)), `${at}: "${s.opts[0]}" doesn't undo "${s.visual.alg}"`);
    }
    // shape questions must show that shape
    if (s.visual?.kind === "ll" && s.q === "What shape is on top?") {
      check(SHAPE[edgePattern(s.visual.state)] === s.opts[0], `${at}: picture is ${edgePattern(s.visual.state)}, answer says ${s.opts[0]}`);
    }
  });
}

let lessons = 0;
for (const u of UNITS) {
  for (const l of u.lessons) {
    for (let k = 0; k < 5; k++) checkSteps(`${u.id}/${l.id}`, l.steps()); // random parts: build a few times
    lessons++;
  }
  if (u.test) for (let k = 0; k < 5; k++) checkSteps(`${u.id}/test`, u.test());
}
check(Object.keys(LESSONS).length === lessons, "lesson ids are not unique");
for (const lv of LEVELS) for (const id of [...lv.skip, ...lv.check]) check(UNITS.some((u) => u.id === id), `level ${lv.id}: unknown unit ${id}`);
for (const lv of LEVELS) for (const id of lv.check) check(!!UNITS.find((u) => u.id === id)?.test, `level ${lv.id}: unit ${id} has no test`);

// ---- streak
const T = "2026-12-15";
const act = (...offsets: number[]): Activity => Object.fromEntries(offsets.map((o) => [addDays(T, o), { xp: 10, lessons: 1, practice: 0 }]));
const s = (a: Activity) => streakOf(a, T);
check(s({}).count === 0, "empty streak");
check(s(act(0)).count === 1 && s(act(0)).today, "today only");
check(s(act(-1)).count === 1 && !s(act(-1)).today, "yesterday keeps the streak alive");
check(s(act(-2)).count === 1 && s(act(-2)).frozen.length === 1, "missed yesterday: still alive, at risk");
check(s(act(-3)).count === 0, "missed two days: streak gone");
check(s(act(0, -1, -2)).count === 3, "three in a row");
check(s(act(0, -2, -3)).count === 3 && s(act(0, -2, -3)).frozen.length === 1, "one missed day is forgiven");
check(s(act(0, -2, -4)).count === 2, "two misses in a week: the second one breaks it");
check(s(act(0, -2, -3, -4, -5, -6, -7, -8, -10)).count === 9, "a second miss more than a week later is forgiven again");
check(s(act(0, -1, -3, -4)).count === 4, "freeze in the middle");
check(addDays("2026-12-31", 1) === "2027-01-01" && addDays("2026-03-01", -1) === "2026-02-28", "date maths");

if (fails) {
  console.error(`course: ${fails} failure(s)`);
  process.exit(1);
}
console.log(`course: all good (${UNITS.length} units, ${lessons} lessons)`);
