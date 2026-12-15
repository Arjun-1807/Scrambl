import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { recordActivity, useActivity } from "../lib/activity";
import { LESSONS, LEVELS, UNITS } from "./content";
import { XP, useCourse } from "./progress";
import StepRunner, { type RunResult } from "./StepRunner";
import { Flame, WeekStrip } from "./widgets";

/** /learn/lesson/:id */
export function LessonPage() {
  const { id = "" } = useParams();
  const nav = useNavigate();
  const course = useCourse();
  const entry = LESSONS[id];
  const [run, setRun] = useState(0);
  const steps = useMemo(() => entry?.lesson.steps() ?? [], [entry, run]); // eslint-disable-line react-hooks/exhaustive-deps
  const [result, setResult] = useState<{ r: RunResult; xp: number; streakBefore: boolean } | null>(null);
  const { streak } = useActivity();

  if (!entry) return <Missing />;
  if (result) {
    const nextId = course.next();
    return (
      <Finish
        title="Lesson complete"
        xp={result.xp}
        r={result.r}
        extended={!result.streakBefore}
        primary={nextId && nextId !== id ? { label: `Next: ${LESSONS[nextId].lesson.title}`, to: `/learn/lesson/${nextId}` } : { label: "Back to the course", to: "/learn" }}
        secondary={nextId && nextId !== id ? { label: "Back to the course", to: "/learn" } : undefined}
        onAgain={() => {
          setResult(null);
          setRun((n) => n + 1);
        }}
      />
    );
  }
  return (
    <StepRunner
      key={run}
      steps={steps}
      mode="lesson"
      onExit={() => nav("/learn")}
      onFinish={(r) => {
        const perfect = r.mistakes === 0;
        const xp = XP.lesson + (perfect ? XP.perfect : 0);
        const before = streak.today;
        course.completeLesson(id, perfect);
        recordActivity("lesson", xp);
        setResult({ r, xp, streakBefore: before });
      }}
    />
  );
}

/** /learn/test/:unit: pass to skip this unit (and everything before it). */
export function TestOutPage() {
  const { unit = "" } = useParams();
  const nav = useNavigate();
  const course = useCourse();
  const { streak } = useActivity();
  const u = UNITS.find((x) => x.id === unit);
  const steps = useMemo(() => u?.test?.() ?? [], [u]);
  const [result, setResult] = useState<{ r: RunResult; passed: boolean; streakBefore: boolean } | null>(null);
  if (!u || !u.test) return <Missing />;
  if (result) {
    return (
      <Finish
        title={result.passed ? `You tested out of ${u.title}` : "Not this time"}
        failed={!result.passed}
        note={result.passed ? "Everything up to here is unlocked." : `You need 80% to skip ${u.title}. Work through the lessons, or try again later.`}
        xp={result.passed ? XP.test : 0}
        r={result.r}
        extended={result.passed && !result.streakBefore}
        primary={{ label: "Back to the course", to: "/learn" }}
      />
    );
  }
  return (
    <StepRunner
      steps={steps}
      mode="test"
      onExit={() => nav("/learn")}
      onFinish={(r) => {
        const passed = r.correct / Math.max(1, r.asked) >= 0.8;
        const before = streak.today;
        if (passed) {
          course.skipUnits(UNITS.slice(0, UNITS.indexOf(u) + 1).map((x) => x.id));
          recordActivity("lesson", XP.test);
        }
        setResult({ r, passed, streakBefore: before });
      }}
    />
  );
}

/** /learn/start: pick a level, confirm it with a short check, and skip what's already known. */
export function PlacementPage() {
  const nav = useNavigate();
  const course = useCourse();
  const [level, setLevel] = useState<(typeof LEVELS)[number] | null>(null);
  const steps = useMemo(() => (level ? level.check.flatMap((uid) => (UNITS.find((u) => u.id === uid)?.test?.() ?? []).slice(0, 3)) : []), [level]);
  const [result, setResult] = useState<{ placed: (typeof LEVELS)[number]; passed: boolean; r: RunResult } | null>(null);

  const place = (l: (typeof LEVELS)[number]) => {
    course.skipUnits([...l.skip]);
    course.set({ placed: l.id });
  };

  if (result) {
    const p = result.placed;
    return (
      <Finish
        title={result.passed ? "You're all set" : "Let's start a little earlier"}
        note={
          result.passed
            ? p.skip.length
              ? `Skipped ${p.skip.length} unit${p.skip.length === 1 ? "" : "s"} you already know. You can still open them any time.`
              : "Starting from the beginning."
            : "A few answers were off, so you'll start one level earlier. You can test out of any unit whenever you're ready."
        }
        failed={!result.passed}
        r={result.r}
        xp={0}
        primary={{ label: "Go to the course", to: "/learn" }}
      />
    );
  }

  if (level && steps.length) {
    return (
      <StepRunner
        steps={steps}
        mode="test"
        onExit={() => setLevel(null)}
        onFinish={(r) => {
          const passed = r.correct / Math.max(1, r.asked) >= 0.7;
          const idx = LEVELS.indexOf(level);
          const placed = passed ? level : LEVELS[Math.max(0, idx - 1)];
          place(placed);
          setResult({ placed, passed, r });
        }}
      />
    );
  }

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-lg mx-auto px-5 py-10 md:py-16 flex flex-col gap-6">
        <div>
          <h1 className="text-[28px] leading-tight">Where are you starting from?</h1>
          <p className="text-muted mt-2">Pick the closest. If you've done some of this before, a quick check (about two minutes) lets you skip what you already know.</p>
        </div>
        <div className="flex flex-col gap-2">
          {LEVELS.map((l) => (
            <button
              key={l.id}
              className="card !rounded-xl text-left px-4 py-3.5 flex items-center gap-4 hover:border-[var(--t-line-strong)] hover:bg-panel2/50 transition-colors"
              onClick={() => {
                if (!l.check.length) {
                  place(l);
                  nav("/learn");
                } else setLevel(l);
              }}
            >
              <LevelBars n={LEVELS.indexOf(l)} />
              <div className="flex-1">
                <div className="font-semibold text-[15px]">{l.title}</div>
                <div className="text-[13px] text-muted">{l.text}</div>
              </div>
              <span className="text-muted">→</span>
            </button>
          ))}
        </div>
        <button className="btn btn-ghost self-start" onClick={() => nav("/learn")}>
          Not now
        </button>
      </div>
    </div>
  );
}

function LevelBars({ n }: { n: number }) {
  return (
    <div className="flex items-end gap-[3px] h-5 shrink-0" aria-hidden>
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className={`w-1.5 rounded-sm ${i <= n ? "bg-accent" : "bg-line"}`} style={{ height: 6 + i * 4 }} />
      ))}
    </div>
  );
}

function Missing() {
  return (
    <div className="p-10 text-center text-muted">
      That lesson doesn't exist. <Link className="text-accent" to="/learn">Back to the course</Link>
    </div>
  );
}

/** End of a lesson, test or placement: what you earned, and where to next. */
function Finish({
  title,
  note,
  xp,
  r,
  extended,
  failed,
  primary,
  secondary,
  onAgain,
}: {
  title: string;
  note?: string;
  xp: number;
  r: RunResult;
  extended?: boolean;
  failed?: boolean;
  primary: { label: string; to: string };
  secondary?: { label: string; to: string };
  onAgain?: () => void;
}) {
  const { streak, activity } = useActivity();
  const acc = r.asked ? Math.round((r.correct / r.asked) * 100) : 100;
  return (
    <div className="h-full overflow-auto">
      <div className="max-w-md mx-auto px-5 py-12 md:py-20 flex flex-col items-center text-center gap-6">
        <div className="relative">
          {!failed && <Burst />}
          <div className={`w-20 h-20 rounded-full grid place-items-center pop-in ${failed ? "bg-panel2 text-muted" : "bg-accent text-on-accent"}`}>
            {failed ? (
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M12 8v5M12 16.5v.5" /></svg>
            ) : (
              <svg width="38" height="38" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5" /></svg>
            )}
          </div>
        </div>
        <div>
          <h1 className="text-[28px] leading-tight">{title}</h1>
          {note && <p className="text-muted mt-2">{note}</p>}
        </div>
        <div className="grid grid-cols-3 gap-2 w-full">
          <Stat label="XP" value={`+${xp}`} accent={xp > 0} />
          <Stat label="Accuracy" value={r.asked ? `${acc}%` : "–"} />
          <Stat label="Streak" value={<span className="inline-flex items-center gap-1"><Flame on={streak.today} size={18} />{streak.count}</span>} />
        </div>
        {extended && (
          <div className="card w-full px-4 py-3 flex flex-col items-center gap-2 fade-in">
            <div className="text-sm font-semibold">{streak.count === 1 ? "Day one of your streak" : `${streak.count} days in a row`}</div>
            <WeekStrip activity={activity} frozen={streak.frozen} />
          </div>
        )}
        <div className="flex flex-col gap-2 w-full mt-2">
          <Link to={primary.to} className="btn btn-primary !h-11 !text-[15px]">
            {primary.label}
          </Link>
          {secondary && (
            <Link to={secondary.to} className="btn btn-ghost !h-10">
              {secondary.label}
            </Link>
          )}
          {onAgain && r.mistakes > 0 && (
            <button className="btn btn-ghost !h-10" onClick={onAgain}>
              Redo for a perfect score
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value, accent }: { label: string; value: React.ReactNode; accent?: boolean }) {
  return (
    <div className="card px-3 py-3">
      <div className="label">{label}</div>
      <div className={`text-xl font-semibold num mt-0.5 ${accent ? "text-accent" : ""}`}>{value}</div>
    </div>
  );
}

/** A small burst of sticker-coloured squares behind the tick. */
function Burst() {
  const colors = ["#ffffff", "#e53935", "#43a047", "#fdd835", "#fb8c00", "#1e63d6"];
  return (
    <div className="absolute inset-0 pointer-events-none" aria-hidden>
      {Array.from({ length: 18 }, (_, i) => {
        const a = (i / 18) * Math.PI * 2;
        const d = 58 + (i % 3) * 14;
        return (
          <span
            key={i}
            className="burst absolute left-1/2 top-1/2 w-2 h-2 rounded-[2px]"
            style={{ background: colors[i % 6], ["--x" as string]: `${Math.cos(a) * d}px`, ["--y" as string]: `${Math.sin(a) * d}px`, animationDelay: `${(i % 4) * 25}ms` }}
          />
        );
      })}
    </div>
  );
}
