import { useNavigate } from "react-router-dom";
import { useAuth, useSettings, type Settings } from "../lib/store";

const LEVELS: { level: Settings["level"]; emoji: string; title: string; text: string; simple: boolean; go: string }[] = [
  { level: "new", emoji: "🌱", title: "I can't solve a cube yet", text: "Start with a step-by-step beginner method. No experience needed.", simple: true, go: "/learn" },
  { level: "beginner", emoji: "🧩", title: "I can solve it, slowly", text: "Time your solves, get faster, and start learning your first algorithms.", simple: true, go: "/home" },
  { level: "intermediate", emoji: "⚡", title: "I speedsolve with CFOP", text: "Learning OLL / PLL / F2L and working on my times.", simple: false, go: "/home" },
  { level: "advanced", emoji: "🏆", title: "I'm experienced", text: "Full CFOP or beyond: ZBLL, blindfolded, other puzzles. Show me everything.", simple: false, go: "/timer" },
];

export default function Onboarding() {
  const [, setSettings] = useSettings();
  const user = useAuth((s) => s.user);
  const navigate = useNavigate();
  return (
    <div className="fixed inset-0 z-50 bg-bg/95 backdrop-blur grid place-items-center p-4 overflow-auto">
      <div className="max-w-2xl w-full flex flex-col gap-5 fade-in">
        <div className="text-center">
          <img src="/favicon.svg" className="w-12 h-12 mx-auto mb-3" alt="" />
          <h1 className="text-2xl font-bold">Welcome{user ? `, ${user.username}` : ""}!</h1>
          <p className="text-muted mt-1">How well do you know the Rubik's cube? This only decides what we show you first.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {LEVELS.map((l) => (
            <button
              key={l.level}
              className="card p-5 text-left hover:border-accent/70 hover:bg-accent/5 transition-colors flex flex-col gap-1"
              onClick={() => {
                setSettings({ level: l.level, simpleMode: l.simple });
                navigate(l.go);
              }}
            >
              <span className="text-3xl">{l.emoji}</span>
              <span className="font-semibold text-lg">{l.title}</span>
              <span className="text-sm text-muted">{l.text}</span>
            </button>
          ))}
        </div>
        <p className="text-center text-xs text-muted">You can change this any time in Settings. Simple mode hides advanced tools until you want them.</p>
      </div>
    </div>
  );
}
