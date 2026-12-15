import { useKVValue } from "../lib/store";
import { UNITS, LESSONS } from "./content";
import type { Unit } from "./types";

/** Saved per account under KV "course". */
export interface CourseState {
  done: Record<string, { at: number; perfect: boolean }>; // lesson id
  skipped: string[]; // unit ids tested out of (or skipped by the placement check)
  placed?: string; // placement level id, once chosen
  goal: number; // daily XP goal
}
const EMPTY: CourseState = { done: {}, skipped: [], goal: 20 };

export const XP = { lesson: 10, perfect: 5, test: 20 };

export function useCourse() {
  const [raw, set] = useKVValue<CourseState>("course", EMPTY);
  const c: CourseState = { ...EMPTY, ...raw };
  const unitDone = (u: Unit) => c.skipped.includes(u.id) || u.lessons.every((l) => c.done[l.id]);
  const lessonDone = (id: string) => !!c.done[id] || c.skipped.includes(LESSONS[id]?.unit.id);
  /** A unit opens when the one before it is finished; lessons open one after another. */
  const unitOpen = (i: number) => i === 0 || unitDone(UNITS[i - 1]) || UNITS[i].lessons.some((l) => c.done[l.id]);
  const lessonOpen = (id: string) => {
    const e = LESSONS[id];
    if (!e) return false;
    const ui = UNITS.indexOf(e.unit);
    if (!unitOpen(ui)) return false;
    return e.index === 0 || lessonDone(e.unit.lessons[e.index - 1].id) || lessonDone(id);
  };
  const next = (): string | null => {
    for (const u of UNITS) for (const l of u.lessons) if (!lessonDone(l.id)) return lessonOpen(l.id) ? l.id : null;
    return null;
  };
  return {
    state: c,
    set: (patch: Partial<CourseState>) => set((p) => ({ ...EMPTY, ...p, ...patch })),
    completeLesson: (id: string, perfect: boolean) => set((p) => ({ ...EMPTY, ...p, done: { ...(p?.done ?? {}), [id]: { at: Date.now(), perfect: perfect || !!p?.done?.[id]?.perfect } } })),
    skipUnits: (ids: string[]) => set((p) => ({ ...EMPTY, ...p, skipped: [...new Set([...(p?.skipped ?? []), ...ids])] })),
    unitDone,
    lessonDone,
    unitOpen,
    lessonOpen,
    next,
  };
}
