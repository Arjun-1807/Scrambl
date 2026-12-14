import { lazy, useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth, useData, useKV, useSettings } from "./lib/store";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import TimerPage from "./pages/TimerPage";
import HomePage from "./pages/HomePage";
const StatsPage = lazy(() => import("./pages/StatsPage"));
const SettingsPage = lazy(() => import("./pages/SettingsPage"));
const TrainerHub = lazy(() => import("./trainer/TrainerHub"));
const AlgSetPage = lazy(() => import("./trainer/AlgSetPage"));
const CrossTrainer = lazy(() => import("./trainer/CrossTrainer"));
const F2LTrainer = lazy(() => import("./trainer/F2LTrainer"));
const FingertricksPage = lazy(() => import("./trainer/FingertricksPage"));
const BldPage = lazy(() => import("./bld/BldPage"));
const LearnHub = lazy(() => import("./learn/LearnHub"));

function Loading() {
  return (
    <div className="h-full grid place-items-center text-muted">
      <div className="animate-pulse">Loading…</div>
    </div>
  );
}

export default function App() {
  const { user, ready, check } = useAuth();
  const kvLoaded = useKV((s) => s.loaded);
  const [settings] = useSettings();

  useEffect(() => {
    check();
  }, [check]);

  useEffect(() => {
    if (user) {
      useKV.getState().load();
      useData.getState().loadSessions();
    }
  }, [user]);

  useEffect(() => {
    document.documentElement.style.setProperty("--accent", settings.accent);
  }, [settings.accent]);

  if (!ready) return <Loading />;
  if (!user) return <LoginPage />;
  if (!kvLoaded) return <Loading />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to={settings.level === "advanced" || settings.level === "intermediate" ? "/timer" : "/home"} replace />} />
        <Route path="home" element={<HomePage />} />
        <Route path="timer" element={<TimerPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="trainer" element={<TrainerHub />} />
        <Route path="trainer/cross" element={<CrossTrainer />} />
        <Route path="trainer/fingertricks" element={<FingertricksPage />} />
        <Route path="trainer/f2l-solver" element={<F2LTrainer />} />
        <Route path="trainer/:setId" element={<AlgSetPage />} />
        <Route path="bld/*" element={<BldPage />} />
        <Route path="learn/*" element={<LearnHub />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  );
}
