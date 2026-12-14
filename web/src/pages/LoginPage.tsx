import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../lib/store";
import { api } from "../lib/api";

export default function LoginPage() {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [registration, setRegistration] = useState("open");

  useEffect(() => {
    api.get<{ registration: string }>("/auth/config").then((c) => setRegistration(c.registration)).catch(() => {});
  }, []);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (mode === "login") await login(username, password);
      else await register(username, password, invite);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-full grid place-items-center p-4 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.15),transparent_60%)]">
      <div className="w-full max-w-sm fade-in">
        <div className="flex flex-col items-center mb-8">
          <img src="/favicon.svg" className="w-14 h-14 mb-3" alt="" />
          <h1 className="text-3xl font-bold tracking-tight">Scrambl</h1>
          <p className="text-muted text-sm mt-1">Timer · Trainer · Blindfolded</p>
        </div>
        <form onSubmit={submit} className="card p-6 flex flex-col gap-4">
          <div className="flex bg-bg rounded-xl p-1 border border-line">
            {(["login", "register"] as const).map((m) => (
              <button
                type="button"
                key={m}
                onClick={() => setMode(m)}
                disabled={m === "register" && registration === "closed"}
                className={`flex-1 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  mode === m ? "bg-panel2 text-white" : "text-muted"
                }`}
              >
                {m === "login" ? "Sign in" : "Create account"}
              </button>
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className="label">Username</span>
            <input className="input" autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="label">Password</span>
            <input
              className="input"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {mode === "register" && registration === "invite" && (
            <label className="flex flex-col gap-1.5">
              <span className="label">Invite code</span>
              <input className="input" value={invite} onChange={(e) => setInvite(e.target.value)} />
            </label>
          )}
          {error && <div className="text-sm text-bad bg-bad/10 border border-bad/30 rounded-lg px-3 py-2">{error}</div>}
          <button className="btn btn-primary py-2.5" disabled={busy || !username || !password}>
            {busy ? "…" : mode === "login" ? "Sign in" : "Create account"}
          </button>
        </form>
      </div>
    </div>
  );
}
