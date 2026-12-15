import { addDays, dayKey, type Activity } from "../lib/activity";

/** Streak flame: coloured when today counts, grey when the streak still needs today's practice. */
export function Flame({ on, size = 16 }: { on: boolean; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 2.5c.4 3.1 2.3 4.7 3.9 6.4 1.7 1.8 3.1 3.8 3.1 6.6A7 7 0 0 1 12 22.5a7 7 0 0 1-7-7c0-2.6 1.3-4.5 2.6-5.8.3 1.6 1.1 2.7 2.4 3.2-.4-3.6.6-7.2 2-10.4z"
        fill={on ? "#ff7a1a" : "var(--t-sticker-off)"}
      />
      <path d="M12 13c1.3 1.4 2.6 2.6 2.6 4.4A2.6 2.6 0 0 1 12 20a2.6 2.6 0 0 1-2.6-2.6c0-1.5.9-2.5 2.6-4.4z" fill={on ? "#ffc53d" : "var(--color-bg)"} opacity={on ? 1 : 0.4} />
    </svg>
  );
}

const DAY = ["S", "M", "T", "W", "T", "F", "S"];

/** The last 7 days: filled when active, dashed when a missed day was forgiven, ring on today. */
export function WeekStrip({ activity, frozen }: { activity: Activity; frozen: string[] }) {
  const today = dayKey();
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  return (
    <div className="flex gap-2">
      {days.map((k) => {
        const a = activity[k];
        const on = !!a && a.lessons + a.practice > 0;
        const fr = frozen.includes(k);
        const [y, m, d] = k.split("-").map(Number);
        return (
          <div key={k} className="flex flex-col items-center gap-1">
            <div
              title={fr ? "Missed, but forgiven (one per week)" : on ? `${a.xp} XP` : ""}
              className={`w-7 h-7 rounded-full grid place-items-center text-[11px] font-semibold transition-colors ${
                on ? "bg-accent text-on-accent" : fr ? "border border-dashed border-accent/70 text-accent" : "bg-panel2 text-muted"
              } ${k === today ? "ring-2 ring-offset-2 ring-offset-[var(--color-panel)] ring-accent/40" : ""}`}
            >
              {on ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg> : fr ? <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9" /></svg> : null}
            </div>
            <span className={`text-[10.5px] ${k === today ? "text-text font-semibold" : "text-muted"}`}>{DAY[new Date(y, m - 1, d).getDay()]}</span>
          </div>
        );
      })}
    </div>
  );
}

/** Today's XP against the daily goal. */
export function GoalRing({ xp, goal, size = 44 }: { xp: number; goal: number; size?: number }) {
  const r = size / 2 - 4;
  const c = 2 * Math.PI * r;
  const f = Math.min(1, xp / goal);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-panel2)" strokeWidth="4.5" />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={f >= 1 ? "var(--color-good)" : "var(--color-accent)"}
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeDasharray={`${c * f} ${c}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
        style={{ transition: "stroke-dasharray .6s ease" }}
      />
    </svg>
  );
}
