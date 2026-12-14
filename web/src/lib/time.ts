export const DNF = Infinity;

/** Effective time in ms: time + penalty, DNF = Infinity. */
export function effective(s: { time_ms: number; penalty: number }): number {
  if (s.penalty === -1) return DNF;
  return s.time_ms + (s.penalty > 0 ? s.penalty : 0);
}

export function fmt(ms: number | null | undefined, decimals = 2): string {
  if (ms == null || Number.isNaN(ms)) return "-";
  if (ms === Infinity) return "DNF";
  const neg = ms < 0;
  ms = Math.abs(ms);
  const factor = decimals === 3 ? 1 : decimals === 1 ? 100 : 10;
  const t = Math.floor(ms / factor) * factor; // truncate like WCA timers
  const totalSec = Math.floor(t / 1000);
  const frac = String(t % 1000).padStart(3, "0").slice(0, decimals);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  let out: string;
  if (h > 0) out = `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  else if (m > 0) out = `${m}:${String(sec).padStart(2, "0")}`;
  else out = String(sec);
  if (decimals > 0) out += "." + frac;
  return (neg ? "-" : "") + out;
}

export function fmtSolve(s: { time_ms: number; penalty: number }, decimals = 2): string {
  if (s.penalty === -1) return "DNF";
  const t = fmt(s.time_ms + Math.max(0, s.penalty), decimals);
  return s.penalty > 0 ? t + "+" : t;
}

/** Parse typed times: "1234" -> 12.34s, "12.34", "1:02.34", "DNF", "12.34+" */
export function parseTyped(input: string): { time_ms: number; penalty: number } | null {
  const s = input.trim().toUpperCase();
  if (!s) return null;
  if (s === "DNF" || s.startsWith("DNF(")) {
    const inner = /DNF\((.+)\)/.exec(s);
    const t = inner ? parseTyped(inner[1]) : null;
    return { time_ms: t?.time_ms ?? 0, penalty: -1 };
  }
  let penalty = 0;
  let body = s;
  if (body.endsWith("+")) {
    penalty = 2000;
    body = body.slice(0, -1);
  }
  let ms: number;
  if (/^\d+$/.test(body)) {
    // digits only: last two are centiseconds (csTimer style)
    const n = body.padStart(3, "0");
    const cs = parseInt(n.slice(-2), 10);
    const rest = n.slice(0, -2);
    const secs = parseInt(rest.slice(-2), 10) + (rest.length > 2 ? parseInt(rest.slice(0, -2), 10) * 60 : 0);
    ms = secs * 1000 + cs * 10;
  } else {
    const parts = body.split(":");
    if (parts.some((p) => !/^\d*\.?\d*$/.test(p) || p === "")) return null;
    ms = 0;
    for (const p of parts) ms = ms * 60 + parseFloat(p);
    ms = Math.round(ms * 1000);
  }
  if (penalty) ms -= 2000;
  if (!Number.isFinite(ms) || ms < 0) return null;
  return { time_ms: ms, penalty };
}

export function fmtDate(ts: number) {
  return new Date(ts).toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
