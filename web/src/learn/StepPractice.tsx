import { useGestures } from "../lib/gestures";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { applyAlg, solved, toCubie } from "../cube/cube.ts";
import { scrambleForCubie } from "../cube/solver333.ts";
import { generateScramble } from "../lib/events";
import { fmt } from "../lib/time";
import { useResults } from "../trainer/progress";
import { practicePosition, stageFrame, STAGES, type Segment } from "./beginner";
import CubePlayer from "./CubePlayer";

const HOLD: Record<number, string> = {
  1: "Scramble with white on top and green in front, and keep holding it that way.",
  2: "Scramble with white on top and green in front. The solution starts by flipping the cube (z2).",
};
const holdText = (n: number) => HOLD[n] ?? "Scramble with white on top and green in front, then turn the cube over (z2) so white is on the bottom and green stays in front.";

interface Pos {
  scramble: string;
  segments: Segment[];
}

export default function StepPractice() {
  const [params, setParams] = useSearchParams();
  const stage = Math.min(7, Math.max(1, Number(params.get("step")) || 1));
  const [pos, setPos] = useState<Pos | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSol, setShowSol] = useState(false);
  const [segIdx, setSegIdx] = useState(-1);
  const [phase, setPhase] = useState<"idle" | "running" | "done">("idle");
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const [last, setLast] = useState<number | null>(null);
  const { stats, add } = useResults("beginner");
  const raf = useRef(0);

  const next = useCallback(async () => {
    setLoading(true);
    setShowSol(false);
    setSegIdx(-1);
    setPhase("idle");
    setLast(null);
    let p = practicePosition(applyAlg(solved(), await generateScramble("333")), stage);
    for (let k = 0; k < 5 && p.segments.every((x) => /^[xyz]/.test(x.alg)); k++) p = practicePosition(applyAlg(solved(), await generateScramble("333")), stage);
    const scramble = await scrambleForCubie(toCubie(p.standard));
    setPos({ scramble, segments: p.segments });
    setLoading(false);
  }, [stage]);

  useEffect(() => {
    next();
  }, [next]);

  useEffect(() => {
    if (phase !== "running") return;
    const tick = () => {
      setNow(performance.now());
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [phase]);

  const toggleTimer = useCallback(() => {
    if (phase === "running") {
      const t = performance.now() - t0;
      setLast(t);
      setPhase("done");
      add(`stage${stage}`, Math.round(t), "practice").catch(() => {});
    } else if (phase === "idle") {
      setT0(performance.now());
      setNow(performance.now());
      setPhase("running");
    } else next();
  }, [phase, t0, stage, add, next]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        toggleTimer();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [toggleTimer]);

  // phones: tap the card = space (start/stop the timer), swipe left = next position
  const tapCard = useRef<HTMLDivElement>(null);
  useGestures(tapCard, { onTap: toggleTimer, onSwipe: (d) => d === "left" && next() });

  const frame = stageFrame(stage);
  const baseSetup = pos ? `${pos.scramble} ${frame}`.trim() : "";
  const setup = pos ? [baseSetup, ...pos.segments.slice(0, Math.max(0, segIdx)).map((s) => s.alg)].join(" ") : "";
  const st = stats[`stage${stage}`];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-1">
        {STAGES.map((s) => (
          <button key={s.n} className={`chip ${stage === s.n ? "chip-on" : ""}`} onClick={() => setParams({ step: String(s.n) })}>
            {s.n}. {s.short}
          </button>
        ))}
      </div>
      <div className="grid lg:grid-cols-[1fr_300px] gap-4">
        <div ref={tapCard} className="card p-6 flex flex-col items-center gap-4 touch-pan-y">
          <div className="label">
            Step {stage}: {STAGES[stage - 1].title}
          </div>
          <div className="text-sm text-muted text-center max-w-xl">{holdText(stage)} Earlier steps are already solved in this scramble.</div>
          <div className={`font-mono text-xl text-center ${loading ? "opacity-40" : ""}`}>{pos?.scramble ?? "…"}</div>
          <div className={`timer-digits text-6xl ${phase === "running" ? "text-accent" : ""}`}>{fmt(phase === "running" ? now - t0 : last ?? 0, 2)}</div>
          <div className="text-sm text-muted">
            {phase === "idle" && (
              <>
                Press <span className="kbd">space</span> to start the timer, solve just this step, and press space again.
              </>
            )}
            {phase === "running" && <>Solving step {stage}…</>}
            {phase === "done" && (
              <>
                Done! Press <span className="kbd">space</span> for the next position.
              </>
            )}
          </div>
          <div className="flex gap-2">
            <button className="btn" onClick={next}>
              New position
            </button>
            <button className="btn" onClick={() => setShowSol(!showSol)}>
              {showSol ? "Hide" : "Show"} solution
            </button>
          </div>
        </div>
        <div className="card p-4 flex flex-col items-center gap-2">
          <div className="label self-start">How your cube should look</div>
          {pos && <CubePlayer setup={setup} alg={showSol && segIdx >= 0 ? pos.segments[segIdx]?.alg ?? "" : ""} size={240} />}
          <div className="text-xs text-muted tabular">
            {st ? `this step: ${st.count} solves · avg ${fmt(st.avg, 2)} · best ${fmt(st.best, 2)}` : "No times for this step yet."}
          </div>
        </div>
      </div>
      {showSol && pos && (
        <div className="card p-3 flex flex-col gap-1 fade-in">
          <div className="text-xs text-muted px-2 pb-1">Click a line to watch it on the cube above.</div>
          {pos.segments.map((s, i) => (
            <button key={i} onClick={() => setSegIdx(i)} className={`text-left flex gap-3 items-baseline px-2 py-1.5 rounded-md text-sm ${i === segIdx ? "bg-accent/15" : "hover:bg-white/5"}`}>
              <span className="font-mono shrink-0 text-accent">{s.alg}</span>
              <span className="text-muted">{s.note}</span>
            </button>
          ))}
          {pos.segments.length === 0 && <div className="text-sm text-muted p-2">Nothing to do: this step happens to be solved already. Get a new position.</div>}
        </div>
      )}
    </div>
  );
}
