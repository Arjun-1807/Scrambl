import { useState, type ReactNode } from "react";
import { DEFAULT_SETTINGS, useAuth, useKV, useSettings, THEMES } from "../lib/store";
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

const FACE_NAMES = ["Up", "Right", "Front", "Down", "Left", "Back"];

export default function SettingsPage() {
  const [s, set] = useSettings();
  const cur = THEMES.some((t) => t.id === s.theme) ? s.theme : "dark";
  const { user, logout } = useAuth();
  const toast = useUI((x) => x.showToast);
  const [oldPw, setOldPw] = useState("");
  const [newPw, setNewPw] = useState("");

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto flex flex-col gap-5">
      <h1 className="text-2xl font-bold">Settings</h1>

      <section className="card p-5">
        <div className="label mb-2">Help</div>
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
        <div className="grid grid-cols-3 gap-3 mb-5 mt-2 max-w-xl">
          {/* older accounts may still have a removed theme saved: show it as Dark */}
          {THEMES.map((t) => (
            <button key={t.id} onClick={() => set({ theme: t.id })} className="group text-left flex flex-col gap-2">
              <div className={`relative aspect-[16/10] rounded-lg overflow-hidden border transition-shadow ${cur === t.id ? "border-accent ring-2 ring-accent/25" : "border-line group-hover:border-muted"}`}>
                {t.id === "system" ? (
                  <>
                    <MiniApp theme="dark" />
                    <div className="absolute inset-0 [clip-path:polygon(100%_0,100%_100%,0_100%)]">
                      <MiniApp theme="light" />
                    </div>
                  </>
                ) : (
                  <MiniApp theme={t.id} />
                )}
              </div>
              <div className="flex items-center gap-2 text-[13px] font-medium">
                <span className={`w-3.5 h-3.5 rounded-full border grid place-items-center ${cur === t.id ? "border-accent" : "border-line"}`}>
                  {cur === t.id && <span className="w-1.5 h-1.5 rounded-full bg-accent" />}
                </span>
                {t.name}
              </div>
            </button>
          ))}
        </div>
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

/** A tiny drawing of the app in one theme, for the theme picker. */
function MiniApp({ theme }: { theme: "dark" | "light" }) {
  return (
    <div data-theme={theme} className="absolute inset-0 bg-bg flex">
      <div className="w-[26%] bg-panel border-r border-line p-[6%] flex flex-col gap-[7%]">
        <div className="h-[9%] w-[70%] rounded-sm bg-text/80" />
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`h-[7%] rounded-sm ${i === 0 ? "bg-panel2 w-full" : "bg-line w-[80%]"}`} />
        ))}
      </div>
      <div className="flex-1 flex flex-col items-center justify-center gap-[6%]">
        <div className="h-[5%] w-[60%] rounded-sm bg-line" />
        <div className="font-semibold tracking-[-0.05em] text-text leading-none" style={{ fontSize: "clamp(14px, 3vw, 24px)" }}>
          12<span className="opacity-50 text-[.62em]">.34</span>
        </div>
        <div className="h-[6%] w-[30%] rounded-sm bg-accent" />
      </div>
    </div>
  );
}
