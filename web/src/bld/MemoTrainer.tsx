import { useGestures, isTouchDevice } from "../lib/gestures";
import PageTip from "../components/PageTip";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { applyAlg, solved } from "../cube/cube.ts";
import { CubeNet } from "../cube/render";
import { generateScramble } from "../lib/events";
import { useSettings } from "../lib/store";
import { api, type TrainerResult } from "../lib/api";
import { fmt } from "../lib/time";
import { METHODS, METHOD_MAP, letterFor, pairs, schemeLabels } from "./bldcore";
import { buildPlan } from "./plan";
import { useScheme, usePairImages, pairWord, pairSound, useSoundStyle, speak, type PairImage } from "./useBld";
import { IconRefresh, IconEye } from "../components/Icons";

type Phase = "ready" | "memo" | "exec" | "done";

export default function MemoTrainer() {
  const [settings, setSettings] = useSettings();
  const [scheme] = useScheme();
  const [images] = usePairImages();
  const method = METHOD_MAP[settings.bldMethod] ?? METHODS[1];
  const [scramble, setScramble] = useState("");
  const [phase, setPhase] = useState<Phase>("ready");
  const [memoStart, setMemoStart] = useState(0);
  const [execStart, setExecStart] = useState(0);
  const [memoTime, setMemoTime] = useState(0);
  const [execTime, setExecTime] = useState(0);
  const [now, setNow] = useState(0);
  const [showAnswer, setShowAnswer] = useState(false);
  const [showNet, setShowNet] = useState(false);
  const [guess, setGuess] = useState({ edges: "", corners: "" });
  const [history, setHistory] = useState<TrainerResult[]>([]);
  const [success, setSuccess] = useState<boolean | null>(null);
  const raf = useRef(0);

  const next = useCallback(async () => {
    setPhase("ready");
    setShowAnswer(false);
    setGuess({ edges: "", corners: "" });
    setSuccess(null);
    setMemoTime(0);
    setExecTime(0);
    setScramble(await generateScramble("333"));
  }, []);

  useEffect(() => {
    next();
    api.get<TrainerResult[]>("/trainer/results?set=bld").then(setHistory).catch(() => {});
  }, [next]);

  const state = useMemo(() => (scramble ? applyAlg(solved(), scramble) : null), [scramble]);
  const plan = useMemo(() => (state ? buildPlan(state, method) : null), [state, method]);

  useEffect(() => {
    if (phase !== "memo" && phase !== "exec") return;
    const tick = () => {
      setNow(performance.now());
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const advance = useCallback(() => {
    const t = performance.now();
    if (phase === "ready") {
      setMemoStart(t);
      setPhase("memo");
    } else if (phase === "memo") {
      setMemoTime(t - memoStart);
      setExecStart(t);
      setPhase("exec");
    } else if (phase === "exec") {
      setExecTime(t - execStart);
      setPhase("done");
    }
  }, [phase, memoStart, execStart]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat && phase !== "done") advance();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [advance, phase]);

  // phones: tap the card instead of pressing space
  const tapCard = useRef<HTMLDivElement>(null);
  useGestures(tapCard, { onTap: () => phase !== "done" && advance() });
  const touch = isTouchDevice();
  const key = touch ? "Tap here" : <>Press <span className="kbd">space</span></>;
  const keyLower = touch ? "tap here" : <>press <span className="kbd">space</span></>;

  async function saveResult(ok: boolean) {
    setSuccess(ok);
    try {
      const r = await api.post<TrainerResult>("/trainer/results", {
        set_id: "bld",
        case_id: method.id,
        time_ms: Math.round(memoTime + execTime),
        mode: ok ? "solved" : "dnf",
        extra: { memo: Math.round(memoTime), exec: Math.round(execTime), scramble },
      });
      setHistory((h) => [...h, r]);
    } catch {
      /* ignore */
    }
  }

  const L = (s: number) => letterFor(scheme, s);
  const edgeLetters = plan ? plan.edgeTargets.map(L) : [];
  const cornerLetters = plan ? plan.cornerTargets.map(L) : [];
  const norm = (x: string) => x.toUpperCase().replace(/[^A-Z]/g, "");
  const edgeOk = norm(guess.edges) === edgeLetters.join("");
  const cornerOk = norm(guess.corners) === cornerLetters.join("");

  const running = phase === "memo" || phase === "exec";
  const shownTime = phase === "memo" ? now - memoStart : phase === "exec" ? memoTime + (now - execStart) : memoTime + execTime;
  const solvedCount = history.filter((h) => h.mode === "solved").length;
  const bestTime = history.filter((h) => h.mode === "solved").reduce((a, h) => Math.min(a, h.time_ms), Infinity);

  return (
    <div className="flex flex-col gap-5">
      <PageTip id="bld" title="New to blindfolded?">
        Read the <b>Learn</b> tab first, then learn the <b>Letter scheme</b>. Start with <b>Old Pochmann</b> (the beginner method): here you get a scramble, memorise it, and the app checks your letters and shows every step of the solution.
      </PageTip>
      <div className="card p-4 flex flex-wrap items-center gap-3">
        <span className="label">Method</span>
        {METHODS.map((m) => (
          <button key={m.id} className={`chip ${method.id === m.id ? "chip-on" : ""}`} onClick={() => setSettings({ bldMethod: m.id })}>
            {m.name}
          </button>
        ))}
        <span className="text-xs text-muted ml-auto">{method.description}</span>
      </div>

      <div ref={tapCard} className="card p-6 flex flex-col items-center gap-4 touch-pan-y">
        <div className="text-xs text-muted">Hold the cube with white on top and green in front, then scramble</div>
        <div className={`font-mono text-center text-xl md:text-2xl ${running ? "opacity-30" : ""}`}>{scramble || "…"}</div>
        <div className={`timer-digits text-7xl ${phase === "memo" ? "text-warn" : phase === "exec" ? "text-accent" : ""}`}>{fmt(shownTime, 2)}</div>
        <div className="text-sm text-muted h-5">
          {phase === "ready" && <>{key} to start memorising</>}
          {phase === "memo" && <>Memorising… {keyLower} when you put the blindfold on</>}
          {phase === "exec" && <>Executing… {keyLower} when done</>}
          {phase === "done" && <>memo {fmt(memoTime, 2)} · execution {fmt(execTime, 2)}</>}
        </div>
        <div className="flex flex-wrap gap-2 justify-center">
          {phase === "done" && success === null && (
            <>
              <button className="btn btn-primary" onClick={() => saveResult(true)}>
                Solved ✓
              </button>
              <button className="btn btn-danger" onClick={() => saveResult(false)}>
                DNF
              </button>
            </>
          )}
          {phase !== "memo" && phase !== "exec" && (
            <button className="btn" onClick={next}>
              <IconRefresh size={14} /> New scramble
            </button>
          )}
          <button className="btn" onClick={() => setShowAnswer(!showAnswer)}>
            <IconEye size={14} /> {showAnswer ? "Hide" : "Show"} memo & solution
          </button>
          <button className="btn" onClick={() => setShowNet(!showNet)}>
            {showNet ? "Hide" : "Show"} cube
          </button>
        </div>
        {showNet && state && <CubeNet state={state} size={20} labels={showAnswer ? schemeLabels(scheme) : undefined} />}
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-4 flex flex-col gap-3">
          <div className="font-semibold">Check your memo</div>
          <div className="text-xs text-muted">Type the letters you traced (spaces are ignored). Corners are traced after edges, so parity swaps are already included.</div>
          <label className="flex items-center gap-2">
            <span className="w-16 text-sm text-muted">Edges</span>
            <input className="input font-mono uppercase" value={guess.edges} onChange={(e) => setGuess({ ...guess, edges: e.target.value })} placeholder="e.g. AB CD EF" />
            {guess.edges && <span className={edgeOk ? "text-good" : "text-bad"}>{edgeOk ? "✓" : "✗"}</span>}
          </label>
          <label className="flex items-center gap-2">
            <span className="w-16 text-sm text-muted">Corners</span>
            <input className="input font-mono uppercase" value={guess.corners} onChange={(e) => setGuess({ ...guess, corners: e.target.value })} placeholder="e.g. GH IJ" />
            {guess.corners && <span className={cornerOk ? "text-good" : "text-bad"}>{cornerOk ? "✓" : "✗"}</span>}
          </label>
          <div className="mt-2 text-sm text-muted">
            BLD results: {solvedCount}/{history.length} solved{Number.isFinite(bestTime) ? ` · best ${fmt(bestTime, 2)}` : ""}
          </div>
          <div className="flex flex-col-reverse gap-0.5 text-sm max-h-40 overflow-auto">
            {history.slice(-15).map((h) => (
              <div key={h.id} className="flex justify-between text-muted">
                <span>{METHOD_MAP[h.case_id]?.name ?? h.case_id}</span>
                <span className={`tabular ${h.mode === "dnf" ? "text-bad" : "text-text"}`}>{h.mode === "dnf" ? `DNF(${fmt(h.time_ms, 2)})` : fmt(h.time_ms, 2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4">
          <div className="font-semibold mb-2">Memo</div>
          {!showAnswer ? (
            <div className="text-sm text-muted">Hidden. Trace it yourself, then press "Show memo & solution" to compare.</div>
          ) : (
            plan && (
              <div className="flex flex-col gap-3 fade-in">
                <MemoRow title="Edges" letters={edgeLetters} images={images} alphabet={scheme.edges} />
                {plan.parity && <div className="text-xs text-warn">Parity: odd number of edge targets</div>}
                <MemoRow title="Corners" letters={cornerLetters} images={images} alphabet={scheme.corners} />
                {(plan.twistedEdges > 0 || plan.twistedCorners > 0) && (
                  <div className="text-xs text-muted">
                    {plan.twistedEdges > 0 && `${plan.twistedEdges} edge(s) flipped in place. `}
                    {plan.twistedCorners > 0 && `${plan.twistedCorners} corner(s) twisted in place. `}
                    These are memorised as two (or three) targets on the same piece.
                  </div>
                )}
              </div>
            )
          )}
        </div>
      </div>

      {showAnswer && plan && (
        <div className="card p-4 fade-in">
          <div className="flex items-center gap-2 mb-3">
            <div className="font-semibold">Execution ({method.name})</div>
            <span className={`chip ${plan.verified ? "!border-good/50 text-good" : "!border-warn/50 text-warn"}`}>{plan.verified ? "verified by simulation" : "contains a rare twist case, check manually"}</span>
          </div>
          <div className="flex flex-col gap-1">
            {plan.steps.map((s, i) => (
              <div key={i} className="flex gap-3 items-baseline text-sm py-1 border-b border-line/40">
                <span className={`w-14 text-xs uppercase ${s.type === "parity" ? "text-warn" : "text-muted"}`}>{s.type}</span>
                <span className="w-12 font-semibold">{s.targets.map(L).join("")}</span>
                <span className="font-mono flex-1">{s.alg}</span>
                {s.note && <span className="text-xs text-muted">{s.note}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MemoRow({ title, letters, images }: { title: string; letters: string[]; images: Record<string, PairImage>; alphabet: string }) {
  const ps = pairs(letters);
  const [soundStyle] = useSoundStyle();
  return (
    <div>
      <div className="label mb-1">
        {title} · {letters.length} targets
      </div>
      <div className="flex flex-wrap gap-2">
        {ps.map((p, i) => (
          <button key={i} className="card px-3 py-1.5 text-left hover:border-accent/60" title="Click to hear the sound" onClick={() => speak(pairWord(images, p) || pairSound(images, p, soundStyle))}>
            <div className="font-mono font-bold text-lg leading-none">{p}</div>
            <div className="text-xs text-muted">{p.length === 2 ? pairWord(images, p) || pairSound(images, p, soundStyle) : "(single)"}</div>
          </button>
        ))}
        {ps.length === 0 && <span className="text-sm text-muted">Nothing to solve</span>}
      </div>
    </div>
  );
}
