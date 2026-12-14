import { DNF, effective } from "./time";

export function trimCount(n: number) {
  return n < 5 ? 0 : Math.ceil(n * 0.05);
}

/** WCA-style average of the given effective times (Infinity = DNF). */
export function averageOf(times: number[]): number {
  const n = times.length;
  if (n === 0) return NaN;
  const k = trimCount(n);
  const sorted = times.slice().sort((a, b) => a - b);
  const kept = sorted.slice(k, n - k);
  if (kept.some((t) => t === DNF)) return DNF;
  return kept.reduce((a, b) => a + b, 0) / kept.length;
}

export function meanOf(times: number[]): number {
  if (times.length === 0) return NaN;
  if (times.some((t) => t === DNF)) return DNF;
  return times.reduce((a, b) => a + b, 0) / times.length;
}

/** Rolling aoN for every index (NaN until N solves exist). Mean-of-3 when n === 3. */
export function rolling(times: number[], n: number, mean = false): number[] {
  const out: number[] = [];
  for (let i = 0; i < times.length; i++) {
    if (i + 1 < n) out.push(NaN);
    else {
      const w = times.slice(i + 1 - n, i + 1);
      out.push(mean ? meanOf(w) : averageOf(w));
    }
  }
  return out;
}

export function bestOf(arr: number[]): { value: number; index: number } {
  let value = NaN;
  let index = -1;
  arr.forEach((v, i) => {
    if (Number.isNaN(v)) return;
    if (Number.isNaN(value) || v < value) {
      value = v;
      index = i;
    }
  });
  return { value, index };
}

export function worstOf(arr: number[]) {
  let value = NaN;
  arr.forEach((v) => {
    if (Number.isNaN(v)) return;
    if (Number.isNaN(value) || v > value) value = v;
  });
  return value;
}

export function stdDev(times: number[]): number {
  const v = times.filter((t) => Number.isFinite(t));
  if (v.length < 2) return NaN;
  const m = v.reduce((a, b) => a + b, 0) / v.length;
  return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / (v.length - 1));
}

export interface SessionStats {
  count: number;
  solved: number;
  mean: number;
  best: number;
  worst: number;
  sd: number;
  averages: { n: number; label: string; current: number; best: number; bestIndex: number }[];
}

export function sessionStats(
  solves: { time_ms: number; penalty: number }[],
  sizes = [3, 5, 12, 50, 100, 1000],
): SessionStats {
  const times = solves.map(effective);
  const finite = times.filter((t) => t !== DNF);
  const averages = sizes
    .filter((n) => n <= Math.max(times.length, 5))
    .map((n) => {
      const r = rolling(times, n, n === 3);
      const b = bestOf(r);
      return { n, label: n === 3 ? "mo3" : `ao${n}`, current: r[r.length - 1] ?? NaN, best: b.value, bestIndex: b.index };
    });
  return {
    count: times.length,
    solved: finite.length,
    mean: finite.length ? finite.reduce((a, b) => a + b, 0) / finite.length : NaN,
    best: finite.length ? Math.min(...finite) : NaN,
    worst: finite.length ? Math.max(...finite) : NaN,
    sd: stdDev(times),
    averages,
  };
}

/** Indices of the trimmed (best/worst) solves within a window, for "(12.34)" display. */
export function trimmedIndices(times: number[]): Set<number> {
  const k = trimCount(times.length);
  const idx = times.map((t, i) => [t, i] as const).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const s = new Set<number>();
  idx.slice(0, k).forEach(([, i]) => s.add(i));
  idx.slice(idx.length - k).forEach(([, i]) => s.add(i));
  return s;
}
