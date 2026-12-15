/**
 * Daily activity, XP and the streak. Stored per account in KV:
 *   activity: { "2026-12-15": { xp, lessons, practice } }   (local dates)
 * A day counts for the streak when anything was done that day: a lesson, a test or practice
 * (timer solves and trainer attempts). One missed day in any 7 is forgiven (a "freeze").
 */
import { useKV, useKVValue } from "./store";

export interface DayActivity {
  xp: number;
  lessons: number;
  practice: number;
}
export type Activity = Record<string, DayActivity>;

/** Local calendar date (never toISOString, which is UTC). */
export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}

/** XP for practice is capped per day so a long timer session doesn't swamp lessons. */
export const PRACTICE_XP_CAP = 10;

export function recordActivity(kind: "lesson" | "practice", xp: number) {
  const kv = useKV.getState();
  if (!kv.loaded) return;
  const all: Activity = { ...(kv.data.activity ?? {}) };
  const k = dayKey();
  const prev = all[k];
  const cur: DayActivity = { xp: prev?.xp ?? 0, lessons: prev?.lessons ?? 0, practice: prev?.practice ?? 0 };
  if (kind === "practice") {
    const practiceXp = Math.max(0, Math.min(xp, PRACTICE_XP_CAP - cur.practice));
    cur.practice += 1;
    cur.xp += practiceXp;
  } else {
    cur.lessons += 1;
    cur.xp += xp;
  }
  all[k] = cur;
  kv.set("activity", all);
}

export interface Streak {
  count: number; // active days in the current run (freezes don't add to it)
  today: boolean; // already active today
  frozen: string[]; // missed days that were forgiven
}

const active = (a: Activity, k: string) => (a[k]?.lessons ?? 0) + (a[k]?.practice ?? 0) > 0;

/** Walk back from today. A run survives a single missed day if no other day in the past week was forgiven. */
export function streakOf(a: Activity, todayKey = dayKey()): Streak {
  const today = active(a, todayKey);
  if (!today) {
    // today isn't over: count the run as if today will be done, without counting today itself,
    // so a forgivable miss yesterday still shows the streak as alive (and at risk)
    const r = streakOf({ ...a, [todayKey]: { xp: 0, lessons: 1, practice: 0 } }, todayKey);
    return { count: Math.max(0, r.count - 1), today: false, frozen: r.frozen };
  }
  let k = todayKey;
  let count = 0;
  const frozen: string[] = [];
  for (let guard = 0; guard < 4000; guard++) {
    if (active(a, k)) {
      count++;
      k = addDays(k, -1);
      continue;
    }
    const prev = addDays(k, -1);
    const recentFreeze = frozen.some((f) => daysBetween(k, f) < 7);
    if (count > 0 && active(a, prev) && !recentFreeze) {
      frozen.push(k);
      k = prev;
      continue;
    }
    break;
  }
  return { count, today, frozen };
}

function daysBetween(a: string, b: string) {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round(Math.abs(Date.UTC(y1, m1 - 1, d1) - Date.UTC(y2, m2 - 1, d2)) / 86400000);
}

export function useActivity() {
  const [a] = useKVValue<Activity>("activity", {});
  const k = dayKey();
  return { activity: a, streak: streakOf(a, k), todayXp: a[k]?.xp ?? 0, totalXp: Object.values(a).reduce((s, d) => s + (d.xp ?? 0), 0) };
}

export const GOALS = [
  { xp: 10, name: "Casual", text: "About 5 minutes a day" },
  { xp: 20, name: "Regular", text: "About 10 minutes a day" },
  { xp: 40, name: "Serious", text: "About 20 minutes a day" },
];
