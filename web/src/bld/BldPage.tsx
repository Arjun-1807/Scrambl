import { NavLink, Route, Routes } from "react-router-dom";
import MemoTrainer from "./MemoTrainer";
import SchemePage from "./SchemePage";
import PairsPage from "./PairsPage";
import AlgsPage from "./AlgsPage";
import LearnPage from "./LearnPage";

const TABS = [
  { to: "/bld", label: "Memo & solve", end: true },
  { to: "/bld/pairs", label: "Letter pairs" },
  { to: "/bld/algs", label: "Algorithms & drills" },
  { to: "/bld/scheme", label: "Letter scheme" },
  { to: "/bld/learn", label: "Learn" },
];

export default function BldPage() {
  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto flex flex-col gap-5">
      <div>
        <h1 className="text-2xl font-bold">Blindfolded</h1>
        <div className="no-scrollbar flex gap-1 mt-3 border-b border-line overflow-x-auto whitespace-nowrap max-md:-mx-4 max-md:px-4 [&>*]:shrink-0">
          {TABS.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) => `px-3 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${isActive ? "border-accent text-text" : "border-transparent text-muted hover:text-text"}`}
            >
              {t.label}
            </NavLink>
          ))}
        </div>
      </div>
      <Routes>
        <Route index element={<MemoTrainer />} />
        <Route path="pairs" element={<PairsPage />} />
        <Route path="algs" element={<AlgsPage />} />
        <Route path="scheme" element={<SchemePage />} />
        <Route path="learn" element={<LearnPage />} />
      </Routes>
    </div>
  );
}
