import { useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS, useAuth, useKV, useSettings } from "../lib/store";
import { api } from "../lib/api";
import { useUI } from "../lib/ui";

function Row({ title, desc, children }: { title: string; desc?: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-4 py-3 border-t border-line/60 first:border-0">
      <div className="flex-1 min-w-0">
        <div className="text-sm font-medium">{title}</div>
        {desc && <div className="text-xs text-muted mt-0.5">{desc}</div>}
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return <div role="switch" aria-checked={on} className={`toggle ${on ? "on" : ""}`} onClick={() => onChange(!on)} />;
}

const ACCENTS = ["#8b5cf6", "#6366f1", "#3b82f6", "#06b6d4", "#10b981", "#22c55e", "#f59e0b", "#f97316", "#ef4444", "#ec4899"];
const FACE_NAMES = ["Up", "Right", "Front", "Down", "Left", "Back"];

export default function SettingsPage() {
  const [s, set] = useSettings();
  const { user, logout } = useAuth();
  const toast = useUI((x) => x.showToast);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="card p-5">
        <div className="label mb-2">You & layout</div>
        <Row title="Your level" desc="Decides what the Home page suggests next">
          <select className="input !w-auto !py-1 text-sm" value={s.level || "beginner"} onChange={(e) => set({ level: e.target.value as typeof s.level })}>
            <option value="new">Can't solve it yet</option>
            <option value="beginner">Can solve it, slowly</option>
            <option value="intermediate">Speedsolving with CFOP</option>
            <option value="advanced">Experienced</option>
          </select>
        </Row>
        <Row title="Simple mode" desc="Hides stats, blindfolded and other advanced tools from the menu, and shows only the main puzzles">
          <Toggle on={s.simpleMode} onChange={(v) => set({ simpleMode: v })} />
        </Row>
        <Row title="Page tips" desc="The short 'how this page works' boxes you dismissed">
          <button className="btn btn-sm" onClick={() => { useKV.getState().set("tipsHidden", []); toast("Tips will show again"); }}>
            Show tips again
          </button>
        </Row>
      </section>

      <section className="card p-5">
        <div className="label mb-2">Timer</div>
        <Row title="WCA inspection" desc="15 second countdown. Over 15s is +2, over 17s is DNF.">
          <Toggle on={s.inspection} onChange={(v) => set({ inspection: v })} />
        </Row>
        <Row title="Inspection voice alerts" desc="Says 8 and 12 seconds out loud">
          <Toggle on={s.inspectionVoice} onChange={(v) => set({ inspectionVoice: v })} />
        </Row>
        <Row title="Hold to start" desc={`${s.holdDelay} ms before the timer turns green`}>
          <input type="range" min={0} max={1000} step={50} value={s.holdDelay} onChange={(e) => set({ holdDelay: Number(e.target.value) })} className="w-40 accent-[var(--color-accent)]" />
        </Row>
        <Row title="Time entry" desc="Use the timer or type times from a stackmat / other timer">
          <select className="input !w-auto !py-1 text-sm" value={s.entryMode} onChange={(e) => set({ entryMode: e.target.value as "timer" | "typing" })}>
            <option value="timer">Timer</option>
            <option value="typing">Typing</option>
          </select>
        </Row>
        <Row title="While running show" desc="Hiding the time can help you focus">
          <select className="input !w-auto !py-1 text-sm" value={s.timerUpdate} onChange={(e) => set({ timerUpdate: e.target.value as "full" | "seconds" | "hidden" })}>
            <option value="full">Full time</option>
            <option value="seconds">Seconds only</option>
            <option value="hidden">Nothing ("solve")</option>
          </select>
        </Row>
        <Row title="Decimals">
          <select className="input !w-auto !py-1 text-sm" value={s.decimals} onChange={(e) => set({ decimals: Number(e.target.value) as 2 | 3 })}>
            <option value={2}>0.01</option>
            <option value={3}>0.001</option>
          </select>
        </Row>
        <Row title="Focus mode" desc="Hide everything except the time while solving">
          <Toggle on={s.focusMode} onChange={(v) => set({ focusMode: v })} />
        </Row>
        <Row title="Averages in the stats panel">
          <div className="flex gap-1 flex-wrap justify-end max-w-64">
            {[5, 12, 25, 50, 100, 200, 500, 1000].map((n) => (
              <button
                key={n}
                className={`chip ${s.statSizes.includes(n) ? "chip-on" : ""}`}
                onClick={() => set({ statSizes: s.statSizes.includes(n) ? s.statSizes.filter((x) => x !== n) : [...s.statSizes, n].sort((a, b) => a - b) })}
              >
                ao{n}
              </button>
            ))}
          </div>
        </Row>
      </section>

      <section className="card p-5">
        <div className="label mb-2">Appearance</div>
        <Row title="Accent color">
          <div className="flex gap-1.5 flex-wrap justify-end max-w-64">
            {ACCENTS.map((c) => (
              <button key={c} className={`w-6 h-6 rounded-full border-2 ${s.accent === c ? "border-white" : "border-transparent"}`} style={{ background: c }} onClick={() => set({ accent: c })} />
            ))}
          </div>
        </Row>
        <Row title="Timer size" desc={`${s.timerFontSize}px`}>
          <input type="range" min={60} max={220} step={10} value={s.timerFontSize} onChange={(e) => set({ timerFontSize: Number(e.target.value) })} className="w-40" />
        </Row>
        <Row title="Scramble text size" desc={`${s.scrambleFontSize}px`}>
          <input type="range" min={14} max={40} step={1} value={s.scrambleFontSize} onChange={(e) => set({ scrambleFontSize: Number(e.target.value) })} className="w-40" />
        </Row>
        <Row title="Show scramble image">
          <Toggle on={s.showScrambleImage} onChange={(v) => set({ showScrambleImage: v })} />
        </Row>
        <Row title="Cube colors" desc="Used for scramble nets and trainer case images">
          <div className="flex gap-2 items-center">
            {s.cubeColors.map((c, i) => (
              <label key={i} title={FACE_NAMES[i]} className="flex flex-col items-center text-[10px] text-muted">
                <input
                  type="color"
                  value={c}
                  className="w-7 h-7 rounded cursor-pointer bg-transparent"
                  onChange={(e) => {
                    const next = s.cubeColors.slice();
                    next[i] = e.target.value;
                    set({ cubeColors: next });
                  }}
                />
                {FACE_NAMES[i][0]}
              </label>
            ))}
            <button className="btn btn-sm btn-ghost" onClick={() => set({ cubeColors: DEFAULT_SETTINGS.cubeColors })}>
              Reset
            </button>
          </div>
        </Row>
      </section>

      <section className="card p-5">
        <div className="label mb-2">Keyboard shortcuts</div>
        <div className="grid grid-cols-2 gap-y-2 text-sm">
          {[
            ["Space (hold)", "Get ready / start"],
            ["Any key", "Stop the timer"],
            ["Esc", "Cancel inspection or a running solve"],
            ["Alt + 1 / 2 / 3", "Last solve OK / +2 / DNF"],
            ["Alt + Z", "Delete last solve"],
            ["Alt + N", "New scramble"],
          ].map(([k, v]) => (
            <div key={k} className="contents">
              <div>
                <span className="kbd">{k}</span>
              </div>
              <div className="text-muted">{v}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="card p-5">
        <div className="label mb-2">Account</div>
        <Row title="Signed in as" desc="Your solves and trainer progress are saved to the server">
          <span className="font-medium">{user?.username}</span>
        </Row>
        <div className="py-3 border-t border-line/60">
          <div className="text-sm font-medium mb-2">Change password</div>
          <div className="flex flex-wrap gap-2">
            <input className="input !w-48" type="password" placeholder="Current password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} />
            <input className="input !w-48" type="password" placeholder="New password" value={newPw} onChange={(e) => setNewPw(e.target.value)} />
            <button
              className="btn"
              disabled={!oldPw || newPw.length < 6}
              onClick={async () => {
                try {
                  await api.post("/auth/password", { oldPassword: oldPw, newPassword: newPw });
                  setOldPw("");
                  setNewPw("");
                  toast("Password changed");
                } catch (e) {
                  toast((e as Error).message);
                }
              }}
            >
              Update
            </button>
          </div>
        </div>
        <Row title="Log out">
          <button className="btn" onClick={logout}>
            Log out
          </button>
        </Row>
      </section>
    </div>
  );
}
