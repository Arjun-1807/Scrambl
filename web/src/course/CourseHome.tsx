import { Link, useNavigate } from "react-router-dom";
import { GOALS, useActivity } from "../lib/activity";
import { useKV } from "../lib/store";
import { LESSONS, UNITS } from "./content";
import { useCourse } from "./progress";
import type { Unit } from "./types";
import { Flame, GoalRing, WeekStrip } from "./widgets";

/** The Learn home: today's plan, then every unit as a path of lessons. */
export default function CourseHome() {
  const course = useCourse();
  const { activity, streak, todayXp, totalXp } = useActivity();
  const goal = course.state.goal;
  const nextId = course.next();
  const next = nextId ? LESSONS[nextId] : null;
  const fresh = !course.state.placed && Object.keys(course.state.done).length === 0;

  return (
    <div className="flex flex-col gap-8 max-w-3xl">
      {fresh ? (
        <Welcome onBeginning={() => course.set({ placed: "new" })} />
      ) : (
        <section className="grid md:grid-cols-[1fr_auto] gap-3">
          {/* continue */}
          <div className="card p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[13px] text-muted">
              <span>{next ? next.unit.title : "Course complete"}</span>
              {next && (
                <>
                  <span className="text-line">/</span>
                  <span>
                    Lesson {next.index + 1} of {next.unit.lessons.length}
                  </span>
                </>
              )}
            </div>
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <h2 className="text-[22px] leading-tight">{next ? next.lesson.title : "You've finished every lesson"}</h2>
              {next ? (
                <Link to={`/learn/lesson/${nextId}`} className="btn btn-primary !h-10 !px-5">
                  {Object.keys(course.state.done).length ? "Continue" : "Start"}
                </Link>
              ) : (
                <Link to="/trainer" className="btn btn-primary !h-10 !px-5">
                  Keep training
                </Link>
              )}
            </div>
            <Practice />
          </div>
          {/* streak + goal */}
          <div className="card p-5 flex flex-col gap-4 md:w-72">
            <div className="flex items-center gap-3">
              <Flame on={streak.today} size={30} />
              <div>
                <div className="text-xl font-semibold num leading-none">
                  {streak.count} day{streak.count === 1 ? "" : "s"}
                </div>
                <div className="text-[12.5px] text-muted mt-1">{streak.today ? "Streak safe for today" : streak.count ? "Practise today to keep it" : "Start a streak today"}</div>
              </div>
            </div>
            <WeekStrip activity={activity} frozen={streak.frozen} />
            <div className="flex items-center gap-3 border-t border-line pt-4">
              <GoalRing xp={todayXp} goal={goal} />
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-medium num">
                  {Math.min(todayXp, goal)} / {goal} XP today
                </div>
                <select className="text-[12.5px] text-muted bg-transparent outline-none cursor-pointer hover:text-text -ml-0.5" value={goal} onChange={(e) => course.set({ goal: Number(e.target.value) })}>
                  {GOALS.map((g) => (
                    <option key={g.xp} value={g.xp}>
                      Goal: {g.name} ({g.xp} XP)
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-right">
                <div className="text-[13px] font-medium num">{totalXp}</div>
                <div className="text-[11.5px] text-muted">total XP</div>
              </div>
            </div>
          </div>
        </section>
      )}

      {UNITS.map((u, i) => (
        <UnitPath key={u.id} unit={u} n={i + 1} open={course.unitOpen(i)} current={next?.unit.id === u.id} />
      ))}
    </div>
  );
}

function Welcome({ onBeginning }: { onBeginning: () => void }) {
  return (
    <section className="card p-6 md:p-8 flex flex-col md:flex-row gap-6 md:items-center">
      <div className="flex-1">
        <h2 className="text-[26px] leading-tight">Learn to solve, one short lesson at a time</h2>
        <p className="text-muted mt-2 max-w-md">From your first turn to full CFOP. Each lesson takes a few minutes: watch it, answer a question, try it on your cube. Practise a little every day to build a streak.</p>
        <div className="flex flex-wrap gap-2 mt-5">
          <Link to="/learn/start" className="btn btn-primary !h-10 !px-5">
            Find my level
          </Link>
          <button className="btn !h-10 !px-5" onClick={onBeginning}>
            Start from the beginning
          </button>
        </div>
      </div>
      <MiniPath />
    </section>
  );
}

/** Decoration for the welcome card: a few lesson nodes. */
function MiniPath() {
  return (
    <div className="hidden md:flex flex-col items-center gap-2 pr-4" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`w-11 h-11 rounded-full grid place-items-center ${i < 2 ? "bg-accent text-on-accent" : i === 2 ? "border-2 border-accent bg-panel" : "bg-panel2"}`} style={{ marginLeft: [0, 40, 10, -30][i] }}>
          {i < 2 && <Check />}
        </div>
      ))}
    </div>
  );
}

/** Algorithms marked "learning" in the trainer: a quick review keeps them fresh. */
function Practice() {
  const kv = useKV((s) => s.data);
  const learning = (set: string) => Object.values((kv[`algs:${set}`] ?? {}) as Record<string, { status?: string }>).filter((p) => p.status === "learning").length;
  const items = [
    ...["oll", "pll", "f2l"].map((s) => ({ n: learning(s), to: `/trainer/${s}`, label: `${s.toUpperCase()} algorithms you're learning` })).filter((x) => x.n > 0),
    { n: 0, to: "/", label: "A timed average of 5" },
  ];
  return (
    <div className="border-t border-line pt-3 flex flex-col">
      <div className="label mb-1">Also today</div>
      {items.map((x) => (
        <Link key={x.to} to={x.to} className="flex items-center gap-2 py-1.5 text-[13.5px] text-muted hover:text-text group">
          <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" />
          <span className="flex-1">{x.n ? <><span className="text-text font-medium num">Review {x.n}</span> {x.label}</> : x.label}</span>
          <span className="opacity-0 group-hover:opacity-100 transition-opacity">→</span>
        </Link>
      ))}
    </div>
  );
}

const Check = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </svg>
);
const Lock = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </svg>
);

/** One unit: heading, then its lessons as nodes on a gently winding path. */
function UnitPath({ unit, n, open, current }: { unit: Unit; n: number; open: boolean; current: boolean }) {
  const course = useCourse();
  const nav = useNavigate();
  const done = unit.lessons.filter((l) => course.lessonDone(l.id)).length;
  const complete = course.unitDone(unit);
  const skipped = course.state.skipped.includes(unit.id);
  const OFFS = [0, 52, 76, 52, 0, -52, -76, -52];

  return (
    <section id={`unit-${unit.id}`} className={`scroll-mt-6 ${!open ? "opacity-80" : ""}`}>
      <div className="flex items-start gap-4 pb-4 border-b border-line">
        <div className="flex-1 min-w-0">
          <div className="text-[12.5px] text-muted">
            Unit {n}
            {complete && <span className="text-good"> · {skipped ? "Skipped" : "Complete"}</span>}
          </div>
          <h2 className="text-xl leading-tight mt-0.5">{unit.title}</h2>
          <p className="text-[13.5px] text-muted mt-1">{unit.blurb}</p>
        </div>
        <div className="flex flex-col items-end gap-2 shrink-0">
          <div className="text-[12.5px] text-muted num">
            {done}/{unit.lessons.length}
          </div>
          <div className="flex gap-1.5">
            {unit.reference && (
              <Link to={unit.reference.to} className="btn btn-sm btn-ghost max-sm:hidden" title={unit.reference.label}>
                Reference
              </Link>
            )}
            {unit.test && !complete && (
              <Link to={`/learn/test/${unit.id}`} className="btn btn-sm">
                Test out
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-col items-center gap-6 py-8">
        {unit.lessons.map((l, i) => {
          const isDone = course.lessonDone(l.id);
          const isOpen = course.lessonOpen(l.id);
          const isNext = current && isOpen && !isDone && (i === 0 || course.lessonDone(unit.lessons[i - 1].id));
          const perfect = course.state.done[l.id]?.perfect;
          return (
            <div key={l.id} className="flex flex-col items-center" style={{ transform: `translateX(${OFFS[i % OFFS.length]}px)` }}>
              <button
                disabled={!isOpen}
                onClick={() => nav(`/learn/lesson/${l.id}`)}
                title={l.title}
                className={`relative w-[60px] h-[60px] rounded-full grid place-items-center transition-transform active:scale-95 ${
                  isDone
                    ? "bg-accent text-on-accent shadow-[0_4px_0_color-mix(in_srgb,var(--color-accent)_55%,black)] hover:brightness-110"
                    : isNext
                      ? "bg-panel border-[3px] border-accent text-accent shadow-[0_4px_0_var(--t-line-strong)] node-pulse"
                      : isOpen
                        ? "bg-panel border-2 border-line text-text shadow-[0_4px_0_var(--t-line-strong)] hover:border-accent"
                        : "bg-panel2 text-[var(--t-faint)] cursor-not-allowed"
                }`}
              >
                {isDone ? <Check size={24} /> : isOpen ? <span className="text-[17px] font-semibold num">{i + 1}</span> : <Lock />}
                {perfect && <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-warn border-2 border-[var(--color-bg)]" title="Perfect score" />}
              </button>
              <div className={`text-[12.5px] mt-2 max-w-40 text-center leading-snug ${isNext ? "text-text font-semibold" : isOpen || isDone ? "text-muted" : "text-[var(--t-faint)]"}`}>{l.title}</div>
              {isNext && (
                <Link to={`/learn/lesson/${l.id}`} className="btn btn-primary btn-sm mt-2">
                  Start
                </Link>
              )}
            </div>
          );
        })}
      </div>
      {!open && unit.test && (
        <div className="text-center -mt-2 mb-2 text-[13px] text-muted">
          Already know this? <Link to={`/learn/test/${unit.id}`} className="text-accent">Test out to jump here</Link>
        </div>
      )}
    </section>
  );
}
