import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { useAuth, useData, useKV, useKVValue, useSettings } from "../lib/store";
import { sessionStats } from "../lib/stats";
import { fmt } from "../lib/time";
import { useResults, type CaseProgress } from "../trainer/progress";
import { OLL_2LOOK } from "../data/oll";
import { PLL_2LOOK } from "../data/pll";
import { STAGES } from "../learn/beginner";

interface Next {
  kicker: string;
  title: string;
  text: string;
  to: string;
  cta: string;
  secondary?: { to: string; label: string };
  progress?: [number, number];
}

function Tile({ to, emoji, title, text }: { to: string; emoji: string; title: string; text: string }) {
  return (
    <Link to={to} className="card p-4 hover:border-accent/60 transition-colors flex gap-3 items-start">
      <span className="text-2xl">{emoji}</span>
      <span>
        <span className="font-semibold block">{title}</span>
        <span className="text-sm text-muted">{text}</span>
      </span>
    </Link>
  );
}

export default function HomePage() {
  const user = useAuth((s) => s.user);
  const [settings, setSettings] = useSettings();
  const kv = useKV((s) => s.data);
  const solves = useData((s) => s.solves);
  const [learnPath, setLearnPath] = useKVValue<string[]>("learnPath", []);
  const { stats: begStats } = useResults("beginner");
  const level = settings.level || "beginner";

  const prog = (id: string) => (kv[`algs:${id}`] ?? {}) as Record<string, CaseProgress>;
  const learnedOf = (id: string, ids?: string[]) => {
    const p = prog(id);
    return (ids ?? Object.keys(p)).filter((x) => p[x]?.status === "learned").length;
  };
  const learningCount = (id: string) => Object.values(prog(id)).filter((x) => x.status === "learning").length;

  const st = sessionStats(solves);
  const ao5 = st.averages.find((a) => a.n === 5)?.current;

  // ---- what to do next
  let next: Next;
  const practiced = (n: number) => begStats[`stage${n}`]?.count ?? 0;
  const beginnerDone = learnPath.includes("beginner");
  if (level === "new" && !beginnerDone) {
    const firstUnpracticed = STAGES.find((s) => practiced(s.n) < 3);
    if (!STAGES.some((s) => practiced(s.n) > 0))
      next = { kicker: "Start here", title: "Learn to solve the cube", text: "7 short steps, each with pictures and a 3D cube that shows you the moves. Take it one step at a time: no rush.", to: "/learn", cta: "Start step 1", secondary: { to: "/learn/solve", label: "Or watch a whole solve" }, progress: [0, 7] };
    else if (firstUnpracticed)
      next = { kicker: "Continue", title: `Step ${firstUnpracticed.n}: ${firstUnpracticed.title}`, text: "Practice this step a few times until it feels easy, then move on to the next.", to: `/learn/practice?step=${firstUnpracticed.n}`, cta: "Practice it", secondary: { to: "/learn", label: "Read the step again" }, progress: [firstUnpracticed.n - 1, 7] };
    else next = { kicker: "Almost there", title: "Solve the whole cube on your own", text: "You've practiced every step. Scramble, start the timer and solve it start to finish. Stuck? The guided solve walks you through any scramble.", to: "/timer", cta: "Open the timer", secondary: { to: "/learn/solve", label: "Guided solve" }, progress: [7, 7] };
  } else if (level === "new" || level === "beginner") {
    const learned4 = learnedOf("oll", OLL_2LOOK) + learnedOf("pll", PLL_2LOOK);
    const total4 = OLL_2LOOK.length + PLL_2LOOK.length;
    if (st.count < 12)
      next = { kicker: "Next step", title: "Time your solves", text: "Do 12 solves with the timer to get your first averages. Your average, not your best single, shows how fast you really are.", to: "/timer", cta: "Open the timer", progress: [st.count, 12] };
    else if (learned4 < total4)
      next = { kicker: "Next step", title: "Learn the 4-look last layer", text: "A handful of algorithms that replace the slowest beginner steps. Start with 2-look PLL, then 2-look OLL. Mark cases as learned as you go.", to: "/trainer/pll?preset=2-look%20PLL", cta: "Start with 2-look PLL", secondary: { to: "/trainer/oll?preset=2-look%20OLL", label: "2-look OLL" }, progress: [learned4, total4] };
    else next = { kicker: "Next step", title: "Learn F2L (first two layers together)", text: "Pair up each corner with its edge and insert them together. It's the biggest speed-up after the beginner method.", to: "/trainer/f2l", cta: "Open F2L", progress: [learnedOf("f2l"), 41] };
  } else if (level === "intermediate") {
    const learningPll = learningCount("pll"),
      learningOll = learningCount("oll");
    if (learningPll || learningOll)
      next = { kicker: "Keep going", title: `Train the ${learningPll + learningOll} cases you're learning`, text: "Short daily sessions with the cases marked 'learning' stick better than long ones.", to: learningPll ? "/trainer/pll" : "/trainer/oll", cta: `Train ${learningPll ? "PLL" : "OLL"}` };
    else if (learnedOf("pll") < 21) next = { kicker: "Next step", title: "Learn full PLL", text: "Pick 2 new PLLs, mark them as learning, and train them until they're automatic.", to: "/trainer/pll", cta: "Open PLL", progress: [learnedOf("pll"), 21] };
    else if (learnedOf("oll") < 57) next = { kicker: "Next step", title: "Learn full OLL", text: "Learn one shape group at a time. Many cases are mirrors of each other.", to: "/trainer/oll", cta: "Open OLL", progress: [learnedOf("oll"), 57] };
    else next = { kicker: "Next step", title: "Sharpen your cross and F2L", text: "Plan the full cross in inspection and compare your F2L with optimal solutions.", to: "/trainer/cross", cta: "Cross trainer" };
  } else next = { kicker: "Jump back in", title: "Timer", text: `${st.count} solves in your current session${ao5 && Number.isFinite(ao5) ? ` · ao5 ${fmt(ao5, 2)}` : ""}.`, to: "/timer", cta: "Open the timer" };

  const tiles: ReactNode[] =
    level === "new"
      ? [
          <Tile key="n" to="/learn/notation" emoji="🔤" title="Notation" text="What R, U' and F2 mean." />,
          <Tile key="s" to="/learn/solve" emoji="🧭" title="Guided solve" text="Follow any scramble move by move." />,
          <Tile key="t" to="/timer" emoji="⏱️" title="Timer" text="Time yourself once you can solve it." />,
        ]
      : level === "beginner"
        ? [
            <Tile key="t" to="/timer" emoji="⏱️" title="Timer" text="Scrambles, times and averages." />,
            <Tile key="f" to="/trainer/fingertricks" emoji="✋" title="Fingertricks" text="Turn faster with good technique." />,
            <Tile key="l" to="/learn/path" emoji="🗺️" title="Learning path" text="What to learn, in what order." />,
          ]
        : [
            <Tile key="t" to="/timer" emoji="⏱️" title="Timer" text="All WCA puzzles, sessions and stats." />,
            <Tile key="a" to="/trainer" emoji="🎯" title="Trainer" text="OLL, PLL, F2L, ZBLL, cross." />,
            <Tile key="b" to="/bld" emoji="🙈" title="Blindfolded" text="Memo, letter pairs and comms." />,
          ];

  return (
    <div className="p-4 md:p-8 max-w-4xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Hi {user?.username} 👋</h1>
        {st.count > 0 && (
          <div className="text-sm text-muted mt-1 tabular">
            Current session: {st.count} solves{Number.isFinite(st.best) ? ` · best ${fmt(st.best, 2)}` : ""}
            {ao5 && Number.isFinite(ao5) ? ` · ao5 ${fmt(ao5, 2)}` : ""}
          </div>
        )}
      </div>

      <div className="card p-6 md:p-8 flex flex-col gap-3 border-accent/40 bg-gradient-to-br from-accent/10 to-transparent">
        <div className="label text-accent">{next.kicker}</div>
        <div className="text-2xl md:text-3xl font-bold">{next.title}</div>
        <div className="text-muted max-w-2xl">{next.text}</div>
        {next.progress && (
          <div className="flex items-center gap-3 max-w-md">
            <div className="flex-1 h-2 rounded-full bg-panel2 overflow-hidden">
              <div className="h-full bg-accent rounded-full transition-all" style={{ width: `${Math.min(100, (100 * next.progress[0]) / Math.max(1, next.progress[1]))}%` }} />
            </div>
            <span className="text-xs text-muted tabular">
              {next.progress[0]}/{next.progress[1]}
            </span>
          </div>
        )}
        <div className="flex flex-wrap gap-2 mt-2">
          <Link to={next.to} className="btn btn-primary !px-5 !py-2.5 text-base">
            {next.cta} →
          </Link>
          {next.secondary && (
            <Link to={next.secondary.to} className="btn !py-2.5">
              {next.secondary.label}
            </Link>
          )}
          {level === "new" && !beginnerDone && (
            <button className="btn btn-ghost !py-2.5 text-sm" onClick={() => {
                setLearnPath([...learnPath, "beginner"]);
                setSettings({ level: "beginner" });
              }}>
              I can already solve it
            </button>
          )}
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-3">{tiles}</div>
    </div>
  );
}
