import { NavLink, Route, Routes } from "react-router-dom";
import BeginnerGuide from "./BeginnerGuide";
import GuidedSolve from "./GuidedSolve";
import StepPractice from "./StepPractice";
import Notation from "./Notation";
import LearningPath from "./LearningPath";

const TABS = [
  { to: "/learn", label: "Beginner method", end: true },
  { to: "/learn/solve", label: "Guided solve" },
  { to: "/learn/practice", label: "Step practice" },
  { to: "/learn/notation", label: "Notation" },
  { to: "/learn/path", label: "Learning path" },
];

export default function LearnHub() {
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Learn</h1>
        <div className="text-sm text-muted">Start from zero: notation, the layer-by-layer beginner method, guided solves, and the road to CFOP.</div>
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
        <Route path="path" element={<LearningPath />} />
      </Routes>
    </div>
  );
}
