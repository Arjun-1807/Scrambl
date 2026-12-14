import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth, useData, useKV, useSettings } from "./lib/store";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import TimerPage from "./pages/TimerPage";
import StatsPage from "./pages/StatsPage";
import SettingsPage from "./pages/SettingsPage";
import TrainerHub from "./trainer/TrainerHub";
import AlgSetPage from "./trainer/AlgSetPage";
import CrossTrainer from "./trainer/CrossTrainer";
import F2LTrainer from "./trainer/F2LTrainer";
import BldPage from "./bld/BldPage";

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
        <Route index element={<TimerPage />} />
        <Route path="stats" element={<StatsPage />} />
        <Route path="trainer" element={<TrainerHub />} />
        <Route path="trainer/cross" element={<CrossTrainer />} />
        <Route path="trainer/f2l-solver" element={<F2LTrainer />} />
        <Route path="trainer/:setId" element={<AlgSetPage />} />
        <Route path="bld/*" element={<BldPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Route>
    </Routes>
  );
}
