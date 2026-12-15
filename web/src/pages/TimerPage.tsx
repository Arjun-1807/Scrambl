import PageTip from "../components/PageTip";
import { InlineLoader } from "../components/CubeLoader";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useData, useSettings } from "../lib/store";
import { useUI } from "../lib/ui";
import { useTimer } from "../lib/useTimer";
import { EVENTS, EVENT_GROUPS, EVENT_MAP, generateScramble } from "../lib/events";
import { effective, fmt, fmtSolve, parseTyped } from "../lib/time";
import { rolling, sessionStats } from "../lib/stats";
import ScramblePreview from "../components/ScramblePreview";
import SolveModal from "../components/SolveModal";
import SessionManager from "../components/SessionManager";
import AverageModal from "../components/AverageModal";
import { IconChevronLeft, IconChevronUp, IconChevronRight, IconCopy, IconEdit, IconRefresh, IconSettings, IconTrash } from "../components/Icons";
import type { Solve } from "../lib/api";
import { isTouchDevice, useGestures, type SwipeDir } from "../lib/gestures";

export function EventSelect({ value, onChange, className = "" }: { value: string; onChange: (v: string) => void; className?: string }) {
  return (
    <select className={`input !w-auto ${className}`} value={value} onChange={(e) => onChange(e.target.value)}>
      {EVENT_GROUPS.map((g) => (
        <optgroup key={g} label={g}>
          {EVENTS.filter((e) => e.group === g).map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

export default function TimerPage() {
  const { sessions, currentId, solves, selectSession, updateSession, addSolve, updateSolve, deleteSolve } = useData();
  const [settings, setSettings] = useSettings();
  const setFocus = useUI((s) => s.setFocus);
  const toast = useUI((s) => s.showToast);
  const session = sessions.find((s) => s.id === currentId);
  const event = session?.puzzle ?? "333";

  const [scramble, setScramble] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1); // -1 = current scramble
  const [loadingScr, setLoadingScr] = useState(false);
  const scrRef = useRef("");
  const nextRef = useRef<{ event: string; p: Promise<string> } | null>(null);
  const [editScr, setEditScr] = useState(false);
  const [modalSolve, setModalSolve] = useState<Solve | null>(null);
  const [avgModal, setAvgModal] = useState<{ start: number; n: number } | null>(null);
  const [manageOpen, setManageOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [lastSolveId, setLastSolveId] = useState<number | null>(null);
  const touchRef = useRef<HTMLDivElement>(null);
  const [sheetOpen, setSheetOpen] = useState(false); // phones: times list slides up from the bottom
  const sheetHandle = useRef<HTMLDivElement>(null);
  useGestures(sheetHandle, { onSwipe: (d) => d === "down" && setSheetOpen(false), onTap: () => setSheetOpen(false) });
  const touch = isTouchDevice();

  const newScramble = useCallback(
    async (ev = event) => {
      setLoadingScr(true);
      let p: Promise<string>;
      if (nextRef.current && nextRef.current.event === ev) p = nextRef.current.p;
      else p = generateScramble(ev);
      nextRef.current = { event: ev, p: generateScramble(ev) }; // prefetch the following one
      const s = await p;
      const prev = scrRef.current;
      if (prev) setHistory((h) => [...h.slice(-49), prev]);
      scrRef.current = s;
      setScramble(s);
      setHistIdx(-1);
      setLoadingScr(false);
    },
    [event],
  );

  useEffect(() => {
    nextRef.current = null;
    scrRef.current = "";
    setScramble("");
    setHistory([]);
    newScramble(event);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [event, currentId]);

  const shownScramble = histIdx >= 0 ? history[histIdx] : scramble;
  const anyModal = !!modalSolve || manageOpen || editScr || !!avgModal || sheetOpen;
  const prevScramble = () => history.length > 0 && histIdx !== 0 && setHistIdx(histIdx === -1 ? history.length - 1 : histIdx - 1);
  const nextScramble = () => (histIdx >= 0 ? setHistIdx(histIdx + 1 >= history.length ? -1 : histIdx + 1) : newScramble());
  const onSwipe = (d: SwipeDir) => {
    if (d === "left") nextScramble();
    else if (d === "right") prevScramble();
    else if (d === "up") setSheetOpen(true);
  };

  const onStop = useCallback(
    async (r: { time_ms: number; penalty: number }) => {
      setFocus(false);
      const scr = shownScramble;
      newScramble();
      try {
        await addSolve({ time_ms: r.time_ms, penalty: r.penalty, scramble: scr, puzzle: event });
        const last = useData.getState().solves.at(-1);
        if (last) setLastSolveId(last.id);
      } catch {
        toast("Could not save solve (offline?)");
      }
    },
    [shownScramble, newScramble, addSolve, event, setFocus, toast],
  );

  const timer = useTimer({
    inspection: settings.inspection,
    inspectionVoice: settings.inspectionVoice,
    holdDelay: settings.holdDelay,
    enabled: settings.entryMode === "timer" && !anyModal,
    onStop,
    onStart: () => settings.focusMode && setFocus(true),
    onCancel: () => setFocus(false),
    touchTarget: touchRef,
    onSwipe,
  });

  useEffect(() => {
    if (timer.phase === "inspect" && settings.focusMode) setFocus(true);
  }, [timer.phase, settings.focusMode, setFocus]);
  useEffect(() => () => setFocus(false), [setFocus]);

  // keyboard shortcuts for the last solve (csTimer style): Alt+1 OK, Alt+2 +2, Alt+3 DNF, Alt+Z delete
  const last = solves.at(-1);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (!e.altKey || anyModal || !last) return;
      if (e.key === "1") updateSolve(last.id, { penalty: 0 });
      else if (e.key === "2") updateSolve(last.id, { penalty: 2000 });
      else if (e.key === "3") updateSolve(last.id, { penalty: -1 });
      else if (e.key.toLowerCase() === "z") deleteSolve(last.id);
      else if (e.key.toLowerCase() === "n") newScramble();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [last, anyModal, updateSolve, deleteSolve, newScramble]);

  const stats = useMemo(() => sessionStats(solves, [3, ...settings.statSizes]), [solves, settings.statSizes]);
  const times = useMemo(() => solves.map(effective), [solves]);
  const ao5 = useMemo(() => rolling(times, 5), [times]);
  const ao12 = useMemo(() => rolling(times, 12), [times]);

  const running = timer.phase === "running";
  const phaseColor =
    timer.phase === "holding" ? "text-bad" : timer.phase === "ready" ? "text-good" : timer.phase === "inspect" ? "text-warn" : "";

  let display: string;
  if (timer.phase === "inspect" || ((timer.phase === "holding" || timer.phase === "ready") && settings.inspection && timer.inspectLeft < 15)) {
    const left = timer.inspectLeft;
    display = left > 0 ? String(Math.ceil(left)) : left > -2 ? "+2" : "DNF";
  } else if (running) {
    display =
      settings.timerUpdate === "hidden" ? "solve" : settings.timerUpdate === "seconds" ? fmt(timer.elapsed, 0) : fmt(timer.elapsed, settings.decimals === 3 ? 2 : settings.decimals);
  } else if (timer.phase === "stopped" && last) {
    display = fmtSolve(last, settings.decimals);
  } else if (timer.phase === "holding" || timer.phase === "ready") {
    display = fmt(0, settings.decimals);
  } else display = last ? fmtSolve(last, settings.decimals) : fmt(0, settings.decimals);

  const focus = running || timer.phase === "inspect" || ((timer.phase === "holding" || timer.phase === "ready") && settings.inspection);

  function submitTyped() {
    const r = parseTyped(typed);
    if (!r) return toast("Could not read that time");
    setTyped("");
    onStop(r);
  }

  const lastShown = solves.at(-1);

  return (
    <div className="h-full flex flex-col lg:flex-row">
      {sheetOpen && <div className="lg:hidden fixed inset-0 z-40 bg-black/50 fade-in" onClick={() => setSheetOpen(false)} />}
      {/* left panel: stats + solves. On phones it is a bottom sheet (swipe up on the timer, or the Times button). */}
      <section
        className={`lg:w-72 shrink-0 lg:border-r border-line flex flex-col min-h-0 lg:order-1 transition-opacity ${focus ? "opacity-0 pointer-events-none" : ""}
          max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:h-[82dvh] max-lg:bg-panel max-lg:rounded-t-2xl max-lg:border-t max-lg:shadow-2xl max-lg:transition-transform max-lg:duration-300 max-lg:pb-[env(safe-area-inset-bottom)] ${sheetOpen ? "" : "max-lg:translate-y-full max-lg:pointer-events-none"}`}
      >
        <div ref={sheetHandle} className="lg:hidden flex flex-col items-center pt-2 pb-1 touch-none">
          <div className="w-10 h-1.5 rounded-full bg-line" />
          <div className="text-[11px] text-muted mt-1">swipe down to close</div>
        </div>
        <div className="px-4 pt-4 pb-3 flex items-center gap-2">
          <select className="input !py-1.5 text-sm font-semibold" value={currentId ?? ""} onChange={(e) => selectSession(Number(e.target.value))}>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <button className="btn btn-sm" title="Manage sessions" onClick={() => setManageOpen(true)}>
            <IconSettings size={15} />
          </button>
        </div>
        <div className="px-4 pb-4 border-b border-line">
          <table className="w-full text-[15px] num">
            <thead>
              <tr className="label">
                <th className="text-left font-semibold pb-1.5"></th>
                <th className="text-right font-semibold pb-1.5">current</th>
                <th className="text-right font-semibold pb-1.5">best</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="text-muted py-1 font-sans text-sm">time</td>
                <td className="text-right">{lastShown ? fmtSolve(lastShown, settings.decimals) : "-"}</td>
                <td className="text-right text-good">{fmt(stats.best, settings.decimals)}</td>
              </tr>
              {stats.averages.map((a) => (
                <tr key={a.n} className="border-t border-line/50">
                  <td className="text-muted py-1 font-sans text-sm">{a.label}</td>
                  <td
                    className="text-right cursor-pointer hover:text-accent"
                    onClick={() => !Number.isNaN(a.current) && setAvgModal({ start: solves.length - a.n, n: a.n })}
                  >
                    {fmt(a.current, settings.decimals)}
                  </td>
                  <td
                    className="text-right cursor-pointer hover:text-accent"
                    onClick={() => a.bestIndex >= 0 && setAvgModal({ start: a.bestIndex - a.n + 1, n: a.n })}
                  >
                    {fmt(a.best, settings.decimals)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="text-xs text-muted mt-3 flex justify-between num">
            <span>
              solves {stats.solved}/{stats.count}
            </span>
            <span>mean {fmt(stats.mean, settings.decimals)}</span>
          </div>
        </div>
        <div className="flex-1 min-h-0 overflow-auto overscroll-contain">
          <table className="w-full text-sm num">
            <thead className="sticky top-0 bg-panel label">
              <tr className="border-b border-line">
                <th className="text-left font-semibold px-4 py-2">#</th>
                <th className="text-right font-semibold px-2">time</th>
                <th className="text-right font-semibold px-2">ao5</th>
                <th className="text-right font-semibold px-4">ao12</th>
              </tr>
            </thead>
            <tbody>
              {solves
                .map((s, i) => ({ s, i }))
                .reverse()
                .map(({ s, i }) => (
                  <tr key={s.id} className={`hover:bg-panel2 cursor-pointer ${s.id === lastSolveId ? "" : ""}`} onClick={() => setModalSolve(s)}>
                    <td className="px-4 py-1.5 text-muted">{i + 1}</td>
                    <td className={`text-right px-2 font-semibold ${s.penalty === -1 ? "text-bad" : ""}`}>{fmtSolve(s, settings.decimals)}</td>
                    <td className="text-right px-2 text-muted hover:text-accent" onClick={(e) => { if (!Number.isNaN(ao5[i])) { e.stopPropagation(); setAvgModal({ start: i - 4, n: 5 }); } }}>
                      {fmt(ao5[i], settings.decimals)}
                    </td>
                    <td className="text-right px-4 text-muted hover:text-accent" onClick={(e) => { if (!Number.isNaN(ao12[i])) { e.stopPropagation(); setAvgModal({ start: i - 11, n: 12 }); } }}>
                      {fmt(ao12[i], settings.decimals)}
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
          {solves.length === 0 && <div className="text-center text-muted text-sm py-8">No solves yet</div>}
        </div>
      </section>

      {/* main */}
      <section ref={touchRef} className="flex-1 min-w-0 min-h-0 flex flex-col lg:order-2 select-none relative max-lg:touch-none">
        <div className={`flex items-center gap-2 px-4 py-3 transition-opacity ${focus ? "opacity-0 pointer-events-none" : ""}`}>
          <EventSelect value={event} onChange={(v) => session && updateSession(session.id, { puzzle: v })} className="!w-auto min-w-0 max-w-[60%] font-medium" />
          <div className="seg ml-auto shrink-0 [&>button]:!px-2">
            <button className="max-sm:!hidden" title="Previous scramble" disabled={history.length === 0 || histIdx === 0} onClick={prevScramble}>
              <IconChevronLeft size={16} />
            </button>
            <button className="max-sm:!hidden" title="Next scramble" onClick={nextScramble}>
              <IconChevronRight size={16} />
            </button>
            <button title="New scramble (Alt+N)" onClick={() => newScramble()}>
              <IconRefresh size={15} />
            </button>
            <button title="Copy scramble" onClick={() => { navigator.clipboard.writeText(shownScramble); toast("Scramble copied"); }}>
              <IconCopy size={15} />
            </button>
            <button title="Enter your own scramble" onClick={() => setEditScr(true)}>
              <IconEdit size={15} />
            </button>
          </div>
        </div>

        {!focus && (
          <div className="px-4 pb-3 max-w-3xl w-full mx-auto">
            <PageTip id="timer" title="Using the timer">
              {touch ? (
                <>
                  <b>1.</b> Scramble your cube with the moves shown (white on top, green in front). <b>2.</b> Touch and hold anywhere here until the numbers turn green, then let go to start. <b>3.</b> Tap to stop. Swipe <b>left/right</b> for the next/previous scramble, <b>up</b> for your times.
                </>
              ) : (
                <>
                  <b>1.</b> Scramble your cube with the moves shown (white on top, green in front). <b>2.</b> Hold <b>space</b> until the numbers turn green, then let go to start. <b>3.</b> Press any key to stop. Your times and averages appear in the times list.
                </>
              )}
            </PageTip>
          </div>
        )}
        <div
          className={`px-6 pt-4 text-center font-mono leading-relaxed transition-opacity whitespace-pre-line max-w-4xl mx-auto [word-spacing:.3em] text-text/90 ${focus ? "opacity-0" : ""} ${loadingScr && !shownScramble ? "text-muted" : ""}`}
          style={{ fontSize: `clamp(15px, max(2.4vw, 4.2vw - 4px), ${settings.scrambleFontSize}px)` }}
        >
          {editScr ? (
            <CustomScramble
              initial={shownScramble}
              onDone={(s) => {
                setEditScr(false);
                if (s != null) {
                  scrRef.current = s;
                  setScramble(s);
                  setHistIdx(-1);
                }
              }}
            />
          ) : (
            shownScramble || (loadingScr ? <span className="font-sans text-[15px]"><InlineLoader label="Generating scramble…" size={20} /></span> : event === "none" ? "" : "…")
          )}
          {histIdx >= 0 && <div className="text-xs text-warn mt-1">viewing previous scramble</div>}
        </div>

        <div className="flex-1 grid place-items-center">
          {settings.entryMode === "typing" ? (
            <div className="flex flex-col items-center gap-3">
              <input
                className="input text-center timer-digits !text-5xl !py-4 !w-72"
                placeholder="0.00"
                value={typed}
                autoFocus
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && submitTyped()}
              />
              <div className="text-xs text-muted">Type a time and press Enter (e.g. 1234 = 12.34, 1:02.5, DNF, 12.3+)</div>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              {/* while solving (or inspecting) the side panels are hidden but still take space, so the digits
                  are drawn in a full-screen layer to sit in the true centre; afterwards they return here */}
              <div className={`timer-digits transition-colors ${phaseColor} ${focus && settings.focusMode ? "invisible" : ""}`} style={{ fontSize: `clamp(64px, max(14vw, 28vw - 8px), ${settings.timerFontSize}px)`, lineHeight: 1 }}>
                <Digits text={display} />
              </div>
              {focus && settings.focusMode && (
                <div className="fixed inset-0 z-40 grid place-items-center pointer-events-none">
                  <div className={`timer-digits transition-colors ${phaseColor}`} style={{ fontSize: `clamp(64px, max(14vw, 28vw - 8px), ${settings.timerFontSize}px)`, lineHeight: 1 }}>
                    <Digits text={display} />
                  </div>
                </div>
              )}
              {!focus && lastShown && timer.phase !== "holding" && timer.phase !== "ready" && (
                <div className="seg mt-6 fade-in">
                  {[
                    [0, "OK"],
                    [2000, "+2"],
                    [-1, "DNF"],
                  ].map(([p, l]) => (
                    <button key={l} className={`!px-3 ${lastShown.penalty === p ? (p === -1 ? "on on-bad" : "on") : ""}`} onClick={() => updateSolve(lastShown.id, { penalty: p as number })}>
                      {l}
                    </button>
                  ))}
                  <button className="hover:!text-bad" title="Delete (Alt+Z)" onClick={() => deleteSolve(lastShown.id)}>
                    <IconTrash size={14} />
                  </button>
                </div>
              )}
              {!focus && (
                <div className="flex gap-12 mt-8">
                  {[
                    ["ao5", ao5.at(-1)],
                    ["ao12", ao12.at(-1)],
                  ].map(([l, v]) => (
                    <div key={l as string} className="flex flex-col items-center">
                      <span className="label">{l}</span>
                      <span className="num text-[22px] font-semibold tracking-[-0.02em] mt-0.5">{fmt(v as number, settings.decimals)}</span>
                    </div>
                  ))}
                </div>
              )}
              {!focus && solves.length === 0 && (
                <div className="mt-6 text-sm text-muted">
                  {touch ? "Touch and hold until the time turns green, let go to start." : <>Hold <span className="kbd">space</span> until the time turns green, release to start.</>}
                  {settings.inspection && " Inspection is on: tap once to start the 15s countdown."}
                </div>
              )}
            </div>
          )}
        </div>

        <div className={`flex items-end justify-between px-4 py-3 gap-3 transition-opacity ${focus ? "opacity-0 pointer-events-none" : ""}`}>
          <div className="flex flex-wrap gap-2 text-xs min-w-0">
            <button className="chip lg:hidden" onClick={() => setSheetOpen(true)}>
              <IconChevronUp size={13} /> Times {solves.length}
            </button>
            <button className={`chip ${settings.inspection ? "chip-on" : ""}`} onClick={() => setSettings({ inspection: !settings.inspection })}>
              Inspection
            </button>
            <button className={`chip ${settings.entryMode === "typing" ? "chip-on" : ""}`} onClick={() => setSettings({ entryMode: settings.entryMode === "typing" ? "timer" : "typing" })}>
              Typing
            </button>
          </div>
          {settings.showScrambleImage && shownScramble && (
            <div className="p-1 sm:p-2 w-[min(240px,32vw)] shrink-0 opacity-90">
              <ScramblePreview event={event} scramble={EVENT_MAP[event]?.group === "Relays" ? "" : shownScramble} size={20} />
            </div>
          )}
        </div>
      </section>

      <SolveModal solve={modalSolve ? solves.find((s) => s.id === modalSolve.id) ?? null : null} index={modalSolve ? solves.findIndex((s) => s.id === modalSolve.id) : undefined} onClose={() => setModalSolve(null)} />
      <SessionManager open={manageOpen} onClose={() => setManageOpen(false)} />
      <AverageModal open={!!avgModal} start={avgModal?.start ?? 0} n={avgModal?.n ?? 5} solves={solves} onClose={() => setAvgModal(null)} />
    </div>
  );
}

/** The time, with the hundredths set smaller and quieter (12.34 → 12 big, .34 small). Non-times are drawn as they are. */
function Digits({ text }: { text: string }) {
  const m = /^(\d[\d:]*)(\.\d+)(\+?)$/.exec(text);
  if (!m) return <>{text}</>;
  return (
    <>
      {m[1]}
      <span className="frac">
        {m[2]}
        {m[3]}
      </span>
    </>
  );
}

function CustomScramble({ initial, onDone }: { initial: string; onDone: (s: string | null) => void }) {
  const [v, setV] = useState(initial);
  return (
    <div className="flex flex-col gap-2 max-w-2xl mx-auto">
      <textarea className="input font-mono" rows={3} value={v} autoFocus onChange={(e) => setV(e.target.value)} />
      <div className="flex gap-2 justify-center">
        <button className="btn btn-sm btn-primary" onClick={() => onDone(v.trim())}>
          Use scramble
        </button>
        <button className="btn btn-sm" onClick={() => onDone(null)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
