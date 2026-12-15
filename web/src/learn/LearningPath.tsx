import { Link } from "react-router-dom";
import { useKVValue } from "../lib/store";
import { useCaseProgress } from "../trainer/progress";
import { OLL_2LOOK } from "../data/oll";
import { PLL_2LOOK } from "../data/pll";

interface Milestone {
  id: string;
  title: string;
  when: string;
  text: string;
  links: { to: string; label: string }[];
  progress?: () => [number, number];
}

export default function LearningPath() {
  const [done, setDone] = useKVValue<string[]>("learnPath", []);
  const [oll] = useCaseProgress("oll");
  const [pll] = useCaseProgress("pll");
  const learned = (p: Record<string, { status?: string }>, ids: string[]) => ids.filter((id) => p[id]?.status === "learned").length;
  const allLearned = (p: Record<string, { status?: string }>, n: number): [number, number] => [Object.values(p).filter((x) => x.status === "learned").length, n];

  const M: Milestone[] = [
    { id: "notation", title: "Read move notation", when: "Start here", text: "Know what R, U', F2, r, M and x mean so you can follow any alg.", links: [{ to: "/learn/notation", label: "Notation" }] },
    { id: "beginner", title: "Solve with the beginner method", when: "First solve", text: "Learn the 7 steps and solve the cube on your own, without looking anything up.", links: [{ to: "/learn", label: "Beginner method" }, { to: "/learn/solve", label: "Guided solve" }, { to: "/learn/practice", label: "Step practice" }] },
    { id: "timer", title: "Time your solves", when: "Right after", text: "Use the timer and aim for a steady average. Practice matters more than new algorithms.", links: [{ to: "/", label: "Timer" }] },
    { id: "fingertricks", title: "Good fingertricks", when: "Early", text: "Turn with fingers and wrists instead of whole-hand grabs. It's much easier to learn good habits early than to fix them later.", links: [{ to: "/trainer/fingertricks", label: "Fingertricks" }] },
    {
      id: "4lll",
      title: "4-look last layer (2-look OLL + 2-look PLL)",
      when: "Beginner → CFOP",
      text: "Replace steps 4–7 with around 16 algorithms: orient the top in two looks (edges, then corners) and permute it in two looks (corners, then edges). Several are already familiar from the beginner method.",
      links: [
        { to: "/learn/last-layer", label: "Lesson" },
        { to: "/trainer/oll", label: "2-look OLL (preset)" },
        { to: "/trainer/pll", label: "2-look PLL (preset)" },
      ],
      progress: () => [learned(oll, OLL_2LOOK) + learned(pll, PLL_2LOOK), OLL_2LOOK.length + PLL_2LOOK.length],
    },
    { id: "f2l", title: "Intuitive F2L", when: "Beginner → CFOP", text: "Solve each first-layer corner together with its middle-layer edge as a pair. Understand how pairs form rather than memorizing 41 cases; it's the biggest jump in speed.", links: [{ to: "/learn/f2l", label: "Lesson" }, { to: "/trainer/f2l", label: "F2L cases" }, { to: "/trainer/f2l-solver", label: "Advanced F2L" }] },
    { id: "cross", title: "Cross on the bottom, planned in inspection", when: "Around 30-40 s", text: "Solve the cross on the bottom so you can see the F2L pieces, and plan the whole cross during the 15 s inspection.", links: [{ to: "/learn/f2l", label: "Lesson" }, { to: "/trainer/cross", label: "Cross trainer" }] },
    { id: "pll", title: "Full PLL", when: "Commonly around sub-45", text: "All 21 PLLs: one-look permutation. Learn a couple at a time; many are variations of each other (e.g. T, Jb and F).", links: [{ to: "/learn/oll-pll", label: "Lesson" }, { to: "/trainer/pll", label: "PLL" }], progress: () => allLearned(pll, 21) },
    { id: "oll", title: "Full OLL", when: "Commonly around sub-25", text: "All 57 OLLs. Learn one shape group at a time; lots of them are mirrors or share triggers.", links: [{ to: "/learn/oll-pll", label: "Lesson" }, { to: "/trainer/oll", label: "OLL" }], progress: () => allLearned(oll, 57) },
    { id: "lookahead", title: "Look-ahead, efficient F2L and first-pair prediction", when: "Sub-20 and beyond", text: "Slow down to never pause, track the next pair while solving the current one, avoid rotations, and plan the cross plus first pair (XCross) in inspection.", links: [{ to: "/trainer/cross", label: "Cross + XCross" }, { to: "/trainer/f2l-solver", label: "F2L solutions" }] },
    { id: "beyond", title: "Beyond CFOP", when: "Whenever you like", text: "ZBLL, blindfolded solving, and other puzzles keep things interesting.", links: [{ to: "/trainer/zbll", label: "ZBLL" }, { to: "/bld", label: "Blindfolded" }] },
  ];

  return (
    <div className="flex flex-col gap-2">
      <div className="card p-4 text-sm text-muted">
        A suggested order from first solve to full CFOP. Times are rough guides, not rules. Don't rush: learning too much at once makes it harder to remember, and practice is what makes you fast. Tick items off as you go.
      </div>
      {M.map((m, i) => {
        const isDone = done.includes(m.id);
        const prog = m.progress?.();
        return (
          <div key={m.id} className={`card p-4 flex gap-4 items-start ${isDone ? "opacity-70" : ""}`}>
            <button
              className={`w-7 h-7 shrink-0 rounded-full border-2 grid place-items-center text-sm ${isDone ? "bg-good border-good text-black" : "border-line text-muted"}`}
              onClick={() => setDone(isDone ? done.filter((x) => x !== m.id) : [...done, m.id])}
              title={isDone ? "Mark as not done" : "Mark as done"}
            >
              {isDone ? "✓" : i + 1}
            </button>
            <div className="flex-1 flex flex-col gap-1">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="font-semibold">{m.title}</span>
                <span className="text-xs text-muted">{m.when}</span>
                {prog && (
                  <span className="text-xs tabular text-accent ml-auto">
                    {prog[0]}/{prog[1]} learned
                  </span>
                )}
              </div>
              <div className="text-sm text-muted">{m.text}</div>
              <div className="flex flex-wrap gap-2 mt-1">
                {m.links.map((l) => (
                  <Link key={l.to + l.label} to={l.to} className="chip hover:border-accent/60">
                    {l.label} →
                  </Link>
                ))}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
