import { useGestures } from "../lib/gestures";
import { InlineLoader } from "../components/CubeLoader";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { type AlgSet, type AlgCase, trainingScramble, caseFrequency } from "./sets";
import { bracketTriggers } from "./triggers";
import CaseImage from "./CaseImage";
import { type CaseProgress, defaultAlg, type CaseStats, type Status } from "./progress";
import { useTimer } from "../lib/useTimer";
import { useSettings } from "../lib/store";
import { FingertrickLine } from "./FingertrickPanel";
import { fingertricks, gripText } from "./fingertricks";
import { fmt } from "../lib/time";
import { IconX, IconEye } from "../components/Icons";
import { expandAlg } from "../cube/cube.ts";
import ScramblePreview from "../components/ScramblePreview";

export type TrainMode = "train" | "drill" | "recap";

interface Attempt {
  caseId: string;
  time: number;
  resultId?: number;
  missed?: boolean;
}

function shuffle<T>(a: T[]): T[] {
  const b = a.slice();
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Weighted pick: slower and unlearned cases come up more often; avoid immediate repeats. */
function weightedPick(ids: string[], weights: number[]) {
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) {
    r -= weights[i];
    if (r <= 0 && weights[i] > 0) return ids[i];
  }
  return ids[ids.length - 1];
}

function smartPick(ids: string[], stats: Record<string, CaseStats>, progress: Record<string, CaseProgress>, last?: string) {
  const known = ids.map((id) => stats[id]?.avg).filter((x): x is number => x != null);
  const mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 1;
  const weights = ids.map((id) => {
    if (ids.length > 1 && id === last) return 0;
    const s = stats[id];
    let w = s ? Math.pow(s.avg / mean, 2) : 2.5;
    const st = progress[id]?.status;
    if (st === "learned") w *= 0.6;
    if (st === "learning") w *= 1.4;
    return Math.max(0.05, w);
  });
  let r = Math.random() * weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < ids.length; i++) {
    r -= weights[i];
    if (r <= 0) return ids[i];
  }
  return ids[ids.length - 1];
}

export default function TrainSession({
  set,
  caseIds,
  mode,
  progress,
  setStatus,
  stats,
  addResult,
  removeResult,
  onExit,
}: {
  set: AlgSet;
  caseIds: string[];
  mode: TrainMode;
  progress: Record<string, CaseProgress>;
  setStatus: (id: string, s: Status) => void;
  stats: Record<string, CaseStats>;
  addResult: (caseId: string, t: number, mode: string) => Promise<{ id: number }>;
  removeResult: (id: number) => Promise<void>;
  onExit: () => void;
}) {
  const [settings, setSettings] = useSettings();
  const showFt = settings.showFingertricks;
  const pickMode = settings.trainPick;
  const fa = (a: string) => (settings.showTriggers ? bracketTriggers(a) : a);
  const caseMap = useMemo(() => Object.fromEntries(set.cases.map((c) => [c.id, c])), [set]);
  const [queue, setQueue] = useState<string[]>(() => (mode === "recap" ? shuffle(caseIds) : []));
  const [current, setCurrent] = useState<{ c: AlgCase; scramble: string; preAuf: string } | null>(null);
  const [attempts, setAttempts] = useState<Attempt[]>([]);
  const [lastShown, setLastShown] = useState<{ c: AlgCase; preAuf: string; time: number; attemptIdx: number } | null>(null);
  const [hint, setHint] = useState(0);
  const [revealed, setRevealed] = useState(false); // drill: answer shown
  const [roundDone, setRoundDone] = useState(false);
  const [drillStart, setDrillStart] = useState(0);
  const touchRef = useRef<HTMLDivElement>(null);
  const lastId = useRef<string | undefined>(undefined);
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const nextCase = useCallback(
    async (q: string[] = queue) => {
      let id: string | undefined;
      let rest = q;
      if (mode === "recap") {
        if (q.length === 0) {
          setRoundDone(true);
          setCurrent(null);
          return;
        }
        [id, ...rest] = q;
        setQueue(rest);
      } else if (pickMode === "realistic") id = weightedPick(caseIds, caseIds.map((x) => caseFrequency(set, caseMap[x])));
      else if (pickMode === "uniform") id = weightedPick(caseIds, caseIds.map((x) => (caseIds.length > 1 && x === lastId.current ? 0 : 1)));
      else id = smartPick(caseIds, statsRef.current, progress, lastId.current);
      lastId.current = id;
      const c = caseMap[id];
      setHint(0);
      setRevealed(false);
      if (mode === "drill") {
        setCurrent({ c, scramble: "", preAuf: "" });
        setDrillStart(performance.now());
        return;
      }
      setCurrent({ c, scramble: "", preAuf: "" });
      const { scramble, preAuf } = await trainingScramble(set, c);
      setCurrent((cur) => (cur && cur.c.id === c.id ? { c, scramble, preAuf } : cur));
    },
    [queue, mode, caseIds, progress, caseMap, set, pickMode],
  );

  useEffect(() => {
    nextCase();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const record = useCallback(
    async (c: AlgCase, time: number, preAuf: string) => {
      const idx = attempts.length;
      setAttempts((a) => [...a, { caseId: c.id, time }]);
      setLastShown({ c, preAuf, time, attemptIdx: idx });
      try {
        const r = await addResult(c.id, Math.round(time), mode);
        setAttempts((a) => a.map((x, i) => (i === idx ? { ...x, resultId: r.id } : x)));
      } catch {
        /* offline: keep local */
      }
    },
    [attempts.length, addResult, mode],
  );

  const timer = useTimer({
    inspection: false,
    inspectionVoice: false,
    holdDelay: settings.holdDelay,
    enabled: mode !== "drill" && !roundDone && !!current?.scramble,
    touchTarget: touchRef,
    // phones: swipe up = show more of the hint (like →), down = hide it (like ←)
    onSwipe: (d) => {
      if (d === "up") setHint((x) => Math.min(algMoves.length, x + Math.max(1, Math.ceil(algMoves.length / 4))));
      else if (d === "down") setHint(0);
    },
    onStop: ({ time_ms }) => {
      if (!current) return;
      record(current.c, time_ms, current.preAuf);
      nextCase();
    },
  });

  // drill: space reveals, then space / buttons grade
  useEffect(() => {
    if (mode !== "drill") return;
    const h = (e: KeyboardEvent) => {
      if (e.code !== "Space" || e.repeat || !current || roundDone) return;
      e.preventDefault();
      if (!revealed) {
        setRevealed(true);
        record(current.c, performance.now() - drillStart, "");
      } else nextCase();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [mode, current, revealed, drillStart, record, nextCase, roundDone]);

  const alg = (c: AlgCase) => defaultAlg(c, progress[c.id]);
  const algMoves = current ? expandAlg(alg(current.c)) : [];

  // arrow keys: → reveals more of the hint, ← hides it
  useEffect(() => {
    if (mode === "drill") return;
    const h = (e: KeyboardEvent) => {
      if (!current || timer.phase === "running") return;
      if (e.key === "ArrowRight") setHint((x) => Math.min(algMoves.length, x + Math.max(1, Math.ceil(algMoves.length / 4))));
      else if (e.key === "ArrowLeft") setHint(0);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [mode, current, timer.phase, algMoves.length]);

  // drill mode on phones: tap = space (reveal, then next case)
  useGestures(touchRef, {
    enabled: mode === "drill",
    onTap: () => {
      if (!current || roundDone) return;
      if (!revealed) {
        setRevealed(true);
        record(current.c, performance.now() - drillStart, "");
      } else nextCase();
    },
  });

  const sessionTimes = attempts.filter((a) => !a.missed).map((a) => a.time);
  const sessionMean = sessionTimes.length ? sessionTimes.reduce((a, b) => a + b, 0) / sessionTimes.length : NaN;

  const perCase = useMemo(() => {
    const m: Record<string, number[]> = {};
    attempts.filter((a) => !a.missed).forEach((a) => (m[a.caseId] ??= []).push(a.time));
    return Object.entries(m)
      .map(([id, t]) => ({ id, avg: t.reduce((a, b) => a + b, 0) / t.length, n: t.length }))
      .sort((a, b) => b.avg - a.avg);
  }, [attempts]);

  function restart(ids: string[]) {
    const q = shuffle(ids);
    setRoundDone(false);
    setQueue(q);
    setAttempts([]);
    setLastShown(null);
    nextCase(q);
  }

  const running = timer.phase === "running";
  const phaseColor = timer.phase === "holding" ? "text-bad" : timer.phase === "ready" ? "text-good" : "";
  const recapProgress = mode === "recap" ? `${caseIds.length - queue.length - (roundDone ? 0 : 1) + (roundDone ? 0 : 0)}/${caseIds.length}` : null;

  return (
    <div className="fixed inset-0 z-40 bg-bg flex flex-col">
      <div className={`flex items-center gap-3 px-4 h-14 border-b border-line transition-opacity ${running ? "opacity-0" : ""}`}>
        <div className="font-semibold">
          {set.name} · {mode === "train" ? "Train" : mode === "drill" ? "Recognition drill" : "Recap"}
        </div>
        <span className="text-sm text-muted">
          {caseIds.length} cases {recapProgress && `· ${Math.max(0, caseIds.length - queue.length - (current ? 1 : 0))}/${caseIds.length} done`}
        </span>
        {mode === "train" && (
          <select
            className="input !w-auto !py-1 text-xs ml-auto"
            value={pickMode}
            title="How cases are chosen"
            onChange={(e) => {
              setSettings({ trainPick: e.target.value as typeof pickMode });
              e.currentTarget.blur();
            }}
          >
            <option value="smart">Smart: slow & new cases more often</option>
            <option value="realistic">Realistic: as often as in real solves</option>
            <option value="uniform">Uniform: every case equally</option>
          </select>
        )}
        <button
          className={`chip ${mode === "train" ? "" : "ml-auto"} ${showFt ? "chip-on" : ""}`}
          title="Show which finger does each move"
          onClick={(e) => {
            setSettings({ showFingertricks: !showFt });
            e.currentTarget.blur();
          }}
        >
          ✋ Fingertricks {showFt ? "on" : "off"}
        </button>
        <span className="text-sm text-muted tabular">
          {attempts.length} attempts · mean {fmt(sessionMean, 2)}
        </span>
        <button className="btn btn-sm" onClick={onExit}>
          <IconX size={14} /> Exit
        </button>
      </div>

      {roundDone ? (
        <div className="flex-1 overflow-auto p-6">
          <div className="max-w-3xl mx-auto flex flex-col gap-4 fade-in">
            <h2 className="text-2xl font-bold">Round complete</h2>
            <div className="text-muted">
              {attempts.length} cases · mean {fmt(sessionMean, 2)}
            </div>
            <div className="flex flex-wrap gap-2">
              <button className="btn btn-primary" onClick={() => restart(caseIds)}>
                Repeat all
              </button>
              <button className="btn" disabled={perCase.length < 2} onClick={() => restart(perCase.slice(0, Math.max(1, Math.ceil(perCase.length / 4))).map((x) => x.id))}>
                Repeat slowest 25%
              </button>
              <button className="btn" disabled={perCase.length < 2} onClick={() => restart(perCase.filter((x) => x.avg > sessionMean).map((x) => x.id))}>
                Repeat slower than mean
              </button>
              <button className="btn" onClick={onExit}>
                Done
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {perCase.map((x) => (
                <div key={x.id} className="card p-2 flex flex-col items-center">
                  <CaseImage set={set} c={caseMap[x.id]} size={64} />
                  <div className="text-xs mt-1">{caseMap[x.id].name}</div>
                  <div className={`text-sm tabular ${x.avg > sessionMean ? "text-warn" : "text-good"}`}>{fmt(x.avg, 2)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div ref={touchRef} className="flex-1 flex flex-col lg:flex-row min-h-0 select-none">
          <div className="flex-1 flex flex-col items-center justify-center gap-6 p-4 min-h-0">
            {mode === "drill" ? (
              current && (
                <div className="flex flex-col items-center gap-5">
                  <CaseImage set={set} c={current.c} size={220} />
                  {revealed ? (
                    <div className="flex flex-col items-center gap-3 fade-in">
                      <div className="text-2xl font-semibold">{current.c.name}</div>
                      <div className="font-mono text-lg text-center">{fa(alg(current.c))}</div>
                      {showFt && <FtCompact alg={alg(current.c)} />}
                      <div className="flex gap-2">
                        <button className="btn btn-primary" onClick={() => nextCase()}>
                          Next (space)
                        </button>
                        <button
                          className="btn"
                          onClick={() => {
                            const last = attempts[attempts.length - 1];
                            if (last?.resultId) removeResult(last.resultId);
                            setAttempts((a) => a.map((x, i) => (i === a.length - 1 ? { ...x, missed: true } : x)));
                            if (mode === "drill") setStatus(current.c.id, "learning");
                            nextCase();
                          }}
                        >
                          I didn't know it
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-muted">
                      Recognise the case, then press <span className="kbd">space</span>
                      <button className="btn btn-sm ml-3" onClick={() => { setRevealed(true); current && record(current.c, performance.now() - drillStart, ""); }}>
                        Reveal
                      </button>
                    </div>
                  )}
                </div>
              )
            ) : (
              <>
                <div className={`font-mono text-center max-w-3xl transition-opacity ${running ? "opacity-0" : ""}`} style={{ fontSize: `clamp(16px, 2.6vw, ${settings.scrambleFontSize + 2}px)` }}>
                  {current?.scramble || <InlineLoader label="Generating scramble…" />}
                </div>
                <div className={`timer-digits ${phaseColor}`} style={{ fontSize: "clamp(64px, 12vw, 140px)", lineHeight: 1 }}>
                  {running ? fmt(timer.elapsed, 1) : fmt(timer.phase === "holding" || timer.phase === "ready" ? 0 : lastShown?.time ?? 0, 2)}
                </div>
                {!running && current && (
                  <div className="flex flex-col items-center gap-2">
                    <button className="btn btn-sm" onClick={() => setHint((h) => Math.min(algMoves.length, h + Math.max(1, Math.ceil(algMoves.length / 4))))}>
                      <IconEye size={14} /> Hint
                    </button>
                    {hint > 0 && showFt && (
                      <div className="fade-in max-w-2xl">
                        <FingertrickLine steps={(fingertricks(alg(current.c), 1)[0]?.steps ?? []).slice(0, hint)} preAuf={current.preAuf || undefined} />
                      </div>
                    )}
                    {hint > 0 && !showFt && (
                      <div className="font-mono text-sm text-muted fade-in">
                        {current.preAuf && <span className="text-accent">({current.preAuf}) </span>}
                        {algMoves.slice(0, hint).join(" ")} {hint < algMoves.length && "…"}
                      </div>
                    )}
                  </div>
                )}
                {!running && !lastShown && (
                  <div className="text-sm text-muted text-center">
                    {set.kind === "f2l" && <div>Scramble with white on top and green in front, then rotate <b className="text-text">z2</b> (white cross on the bottom).</div>}
                    Hold space (or touch) to start, any key to stop.
                  </div>
                )}
              </>
            )}
          </div>

          {/* side panel: last case */}
          <aside className={`lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-line p-4 overflow-auto transition-opacity ${running ? "opacity-0" : ""}`}>
            {lastShown && mode !== "drill" ? (
              <div className="flex flex-col items-center gap-3 fade-in">
                <div className="label self-start">Last case</div>
                <CaseImage set={set} c={lastShown.c} size={140} />
                <div className="text-lg font-semibold">
                  {lastShown.c.name} <span className="text-muted tabular font-normal">{fmt(lastShown.time, 2)}</span>
                </div>
                <div className="font-mono text-sm text-center">
                  {lastShown.preAuf && <span className="text-accent">({lastShown.preAuf}) </span>}
                  {fa(alg(lastShown.c))}
                </div>
                {showFt && <FtCompact alg={alg(lastShown.c)} />}
                <div className="flex gap-1">
                  {(["unknown", "learning", "learned"] as Status[]).map((s) => (
                    <button key={s} className={`chip ${(progress[lastShown.c.id]?.status ?? "unknown") === s ? "chip-on" : ""}`} onClick={() => setStatus(lastShown.c.id, s)}>
                      {s}
                    </button>
                  ))}
                </div>
                <button
                  className="btn btn-sm btn-danger"
                  onClick={() => {
                    const a = attempts[lastShown.attemptIdx];
                    if (a?.resultId) removeResult(a.resultId);
                    setAttempts((x) => x.filter((_, i) => i !== lastShown.attemptIdx));
                    setLastShown(null);
                  }}
                >
                  Delete this time
                </button>
                {lastShown.c.id && stats[lastShown.c.id] && (
                  <div className="text-xs text-muted">
                    all-time: {stats[lastShown.c.id].count} solves · avg {fmt(stats[lastShown.c.id].avg, 2)} · best {fmt(stats[lastShown.c.id].best, 2)}
                  </div>
                )}
              </div>
            ) : (
              current?.scramble && mode !== "drill" && (
                <div className="flex flex-col items-center gap-2">
                  <div className="label self-start">Scramble preview</div>
                  <ScramblePreview event="333" scramble={current.scramble} size={14} />
                </div>
              )
            )}
            {attempts.length > 0 && (
              <div className="mt-5">
                <div className="label mb-2">This session</div>
                <div className="flex flex-col-reverse gap-0.5 text-sm">
                  {attempts.map((a, i) => (
                    <div key={i} className={`flex justify-between ${a.missed ? "text-bad line-through" : ""}`}>
                      <span className="text-muted">
                        {i + 1}. {caseMap[a.caseId]?.name}
                      </span>
                      <span className="tabular">{fmt(a.time, 2)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}

function FtCompact({ alg }: { alg: string }) {
  const v = fingertricks(alg, 1)[0];
  if (!v) return null;
  return (
    <div className="flex flex-col items-center gap-1 max-w-md">
      <FingertrickLine steps={v.steps} />
      <div className="text-[11px] text-muted text-center">
        Start: {gripText(v.start)}. Hover a move for details. All options are in the case details.
      </div>
    </div>
  );
}
