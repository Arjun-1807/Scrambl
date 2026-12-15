import { lazy, useEffect } from "react";
import { Loader } from "./components/CubeLoader";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth, useData, useKV, useSettings, resolveTheme } from "./lib/store";
import Layout from "./components/Layout";
import LoginPage from "./pages/LoginPage";
import TimerPage from "./pages/TimerPage";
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
    <div className="h-full grid place-items-center">
      <Loader size={48} />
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
    const apply = () => {
      const t = resolveTheme(settings.theme);
      document.documentElement.dataset.theme = t;
      document.querySelector('meta[name="theme-color"]')?.setAttribute("content", t === "light" ? "#ece8e1" : "#0c0c0e");
    };
    apply();
    try {
      localStorage.setItem("scrambl-theme", settings.theme); // read by index.html before React loads, so there is no flash
    } catch {}
    const mq = matchMedia("(prefers-color-scheme: light)");
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [settings.theme]);

  if (!ready) return <Loading />;
  if (!user) return <LoginPage />;
  if (!kvLoaded) return <Loading />;

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<TimerPage />} />
        <Route path="timer" element={<Navigate to="/" replace />} />
        <Route path="home" element={<Navigate to="/" replace />} />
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
