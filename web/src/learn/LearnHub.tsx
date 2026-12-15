import { Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import BeginnerGuide from "./BeginnerGuide";
import GuidedSolve from "./GuidedSolve";
import StepPractice from "./StepPractice";
import Notation from "./Notation";
import LastLayerLesson from "./lessons/LastLayerLesson";
import F2LLesson from "./lessons/F2LLesson";
import OllPllLesson from "./lessons/OllPllLesson";
import CourseHome from "../course/CourseHome";
import { LessonPage, PlacementPage, TestOutPage } from "../course/CoursePages";

/** The full guides, still here for looking things up. */
const REFERENCE = [
  { to: "/learn/beginner", label: "Beginner method" },
  { to: "/learn/solve", label: "Guided solve" },
  { to: "/learn/practice", label: "Step practice" },
  { to: "/learn/notation", label: "Notation" },
  { to: "/learn/last-layer", label: "4-look last layer" },
  { to: "/learn/f2l", label: "Cross & F2L" },
  { to: "/learn/oll-pll", label: "Full OLL & PLL" },
];

export default function LearnHub() {
  return (
    <Routes>
      {/* lessons and checks take the whole page, with nothing else to look at */}
      <Route path="lesson/:id" element={<LessonPage />} />
      <Route path="test/:unit" element={<TestOutPage />} />
      <Route path="start" element={<PlacementPage />} />
      <Route path="path" element={<Navigate to="/learn" replace />} />
      <Route path="*" element={<Hub />} />
    </Routes>
  );
}

function Hub() {
  const loc = useLocation();
  const inReference = loc.pathname !== "/learn" && loc.pathname !== "/learn/";
  return (
    <div className="p-4 md:px-10 md:py-8 max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-[28px] leading-tight">Learn</h1>
        <div className="no-scrollbar flex items-center gap-1 mt-4 border-b border-line overflow-x-auto whitespace-nowrap max-md:-mx-4 max-md:px-4 [&>*]:shrink-0">
          <NavLink to="/learn" end className={tab}>
            Course
          </NavLink>
          <span className="w-px h-4 bg-line mx-2" />
          <span className="text-[12px] text-muted mr-1">Reference</span>
          {REFERENCE.map((t) => (
            <NavLink key={t.to} to={t.to} className={tab}>
              {t.label}
            </NavLink>
          ))}
        </div>
      </div>
      {inReference && <div className="text-[13px] text-muted -mt-2">The complete guide on one page, for looking things up. The course teaches the same things step by step.</div>}
      <Routes>
        <Route index element={<CourseHome />} />
        <Route path="beginner" element={<BeginnerGuide />} />
        <Route path="solve" element={<GuidedSolve />} />
        <Route path="practice" element={<StepPractice />} />
        <Route path="notation" element={<Notation />} />
        <Route path="last-layer" element={<LastLayerLesson />} />
        <Route path="f2l" element={<F2LLesson />} />
        <Route path="oll-pll" element={<OllPllLesson />} />
      </Routes>
    </div>
  );
}

const tab = ({ isActive }: { isActive: boolean }) =>
  `px-2.5 py-2 text-[13px] font-medium border-b-2 -mb-px transition-colors whitespace-nowrap ${isActive ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`;
