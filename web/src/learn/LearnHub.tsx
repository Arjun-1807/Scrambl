import { NavLink, Route, Routes } from "react-router-dom";
import BeginnerGuide from "./BeginnerGuide";
import GuidedSolve from "./GuidedSolve";
import StepPractice from "./StepPractice";
import Notation from "./Notation";
import LearningPath from "./LearningPath";
import LastLayerLesson from "./lessons/LastLayerLesson";
import F2LLesson from "./lessons/F2LLesson";
import OllPllLesson from "./lessons/OllPllLesson";

const TABS = [
  { to: "/learn", label: "Beginner method", end: true },
  { to: "/learn/solve", label: "Guided solve" },
  { to: "/learn/practice", label: "Step practice" },
  { to: "/learn/notation", label: "Notation" },
  { to: "/learn/last-layer", label: "4-look last layer" },
  { to: "/learn/f2l", label: "Cross & F2L" },
  { to: "/learn/oll-pll", label: "Full OLL & PLL" },
  { to: "/learn/path", label: "Learning path" },
];

export default function LearnHub() {
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Learn</h1>
        <div className="text-sm text-muted">Start from zero with notation and the layer-by-layer beginner method, then learn each CFOP step here before you train it.</div>
        <div className="flex flex-wrap gap-1 mt-3 border-b border-line">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) => `px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${isActive ? "border-accent text-white" : "border-transparent text-muted hover:text-text"}`}
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </div>
      <Routes>
        <Route index element={<BeginnerGuide />} />
        <Route path="solve" element={<GuidedSolve />} />
        <Route path="practice" element={<StepPractice />} />
        <Route path="notation" element={<Notation />} />
        <Route path="last-layer" element={<LastLayerLesson />} />
        <Route path="f2l" element={<F2LLesson />} />
        <Route path="oll-pll" element={<OllPllLesson />} />
        <Route path="path" element={<LearningPath />} />
      </Routes>
    </div>
  );
}
