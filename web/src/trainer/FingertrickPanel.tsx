import { useEffect, useMemo, useRef, useState } from "react";
import { expandAlg, invertAlg } from "../cube/cube.ts";
import { fingertricks, gripText, type Variant, type Step } from "./fingertricks";

const HAND_COLOR: Record<string, string> = {
  R: "var(--color-accent)",
  L: "#22d3ee",
  both: "#f59e0b",
  rot: "#94a3b8",
};

export function HandLegend() {
  return (
    <div className="flex flex-wrap gap-3 text-[11px] text-muted">
      <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: HAND_COLOR.R }} />right hand</span>
      <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: HAND_COLOR.L }} />left hand</span>
      <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: HAND_COLOR.both }} />both</span>
      <span><span className="inline-block w-2 h-2 rounded-full mr-1" style={{ background: HAND_COLOR.rot }} />rotation</span>
      <span>↻ = regrip</span>
    </div>
  );
}

/** Compact inline row: each move with its finger code under it. */
export function FingertrickLine({ steps, active, onPick, preAuf }: { steps: Step[]; active?: number; onPick?: (i: number) => void; preAuf?: string }) {
  return (
    <div className="flex flex-wrap gap-1 justify-center">
      {preAuf && (
        <div className="flex flex-col items-center px-1.5 py-1 rounded-md border border-dashed border-line">
          <span className="font-mono text-sm text-accent">{preAuf}</span>
          <span className="text-[10px] text-muted">AUF</span>
        </div>
      )}
      {steps.map((s, i) => (
        <div key={i} className="flex items-center gap-1">
          {s.regrip && (
            <span className="text-warn text-sm" title={s.regrip}>
              ↻
            </span>
          )}
          <button
            type="button"
            title={s.tech.text}
            onClick={() => onPick?.(i)}
            className={`flex flex-col items-center px-1.5 py-1 rounded-md border transition-colors ${active === i ? "border-accent bg-accent/15" : "border-line/60 hover:border-line"}`}
          >
            <span className="font-mono text-sm leading-tight">{s.move}</span>
            <span className="text-[10px] font-semibold leading-tight" style={{ color: HAND_COLOR[s.tech.hand] }}>
              {s.tech.code}
            </span>
          </button>
        </div>
      ))}
    </div>
  );
}

/** Variant chooser + line + player. */
export default function FingertrickPanel({ alg, stickering, compact = false, preAuf, setupPrefix = "" }: { alg: string; stickering?: string; compact?: boolean; preAuf?: string; setupPrefix?: string }) {
  const variants = useMemo(() => fingertricks(alg, 3), [alg]);
  const [vi, setVi] = useState(0);
  const [step, setStep] = useState(-1);
  useEffect(() => {
    setVi(0);
    setStep(-1);
  }, [alg]);
  const v: Variant | undefined = variants[Math.min(vi, variants.length - 1)];
  if (!v) return <div className="text-sm text-muted">Couldn't analyse this alg.</div>;
  const cur = step >= 0 ? v.steps[step] : null;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {variants.map((x, i) => (
          <button key={i} className={`chip ${i === vi ? "chip-on" : ""}`} onClick={() => setVi(i)} title={`effort ${x.cost.toFixed(1)}, ${x.regrips} regrip(s)`}>
            {i === 0 ? "★ " : ""}
            {x.label} · {x.regrips} regrip{x.regrips === 1 ? "" : "s"}
          </button>
        ))}
      </div>
      <div className="text-xs text-muted">
        Start: <span className="text-text">{gripText(v.start)}</span>
      </div>
      <FingertrickLine steps={v.steps} active={step} onPick={setStep} preAuf={preAuf} />
      {!compact && <HandLegend />}
      <div className="min-h-10 text-sm text-center">
        {cur ? (
          <>
            {cur.regrip && <div className="text-warn text-xs">↻ First {cur.regrip}</div>}
            <span className="font-mono font-bold mr-2">{cur.move}</span>
            <span style={{ color: HAND_COLOR[cur.tech.hand] }}>{cur.tech.text}</span>
          </>
        ) : (
          <span className="text-muted">Click a move, or step through with the player.</span>
        )}
      </div>
      {!compact && <AlgPlayer alg={alg} step={step} setStep={setStep} total={v.steps.length} stickering={stickering} setupPrefix={setupPrefix} />}
    </div>
  );
}

/**
 * 3D player synced with the step list: shows the state before move `step`, then animates that move.
 * step = -1 means the start position (the case).
 */
export function AlgPlayer({ alg, step, setStep, total, stickering, setupPrefix = "" }: { alg: string; step: number; setStep: (n: number | ((n: number) => number)) => void; total: number; stickering?: string; setupPrefix?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const moves = useMemo(() => {
    try {
      return expandAlg(alg);
    } catch {
      return [];
    }
  }, [alg]);
  const setup = useMemo(() => {
    try {
      return `${setupPrefix} ${invertAlg(alg)}`.trim();
    } catch {
      return "";
    }
  }, [alg, setupPrefix]);

  useEffect(() => {
    let cancelled = false;
    import("cubing/twisty").then(({ TwistyPlayer }) => {
      if (cancelled || !ref.current || player.current) return;
      const p = new TwistyPlayer({
        puzzle: "3x3x3",
        background: "none",
        controlPanel: "none",
        hintFacelets: "none",
        backView: "none",
        experimentalSetupAlg: setup,
        alg: "",
        tempoScale: speed,
        ...(stickering ? { experimentalStickering: stickering as any } : {}),
      });
      p.style.width = "100%";
      p.style.height = "100%";
      ref.current.appendChild(p);
      player.current = p;
    });
    return () => {
      cancelled = true;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(
    () => () => {
      player.current?.remove();
      player.current = null;
    },
    [],
  );

  // sync the 3D cube with the current step
  useEffect(() => {
    const p = player.current;
    if (!p) return;
    p.tempoScale = speed;
    if (step < 0) {
      p.experimentalSetupAlg = setup;
      p.alg = "";
      return;
    }
    p.experimentalSetupAlg = [setup, ...moves.slice(0, step)].join(" ");
    p.alg = moves[step] ?? "";
    p.jumpToStart?.();
    p.play?.();
  }, [step, setup, moves, speed]);

  // reset when alg changes
  useEffect(() => {
    setPlaying(false);
  }, [alg]);

  // autoplay
  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setStep((s: number) => {
        if (s + 1 >= total) {
          setPlaying(false);
          return s;
        }
        return s + 1;
      });
    }, 900 / speed);
    return () => clearInterval(id);
  }, [playing, speed, total, setStep]);

  return (
    <div className="flex flex-col items-center gap-2">
      <div ref={ref} className="w-56 h-56" />
      <div className="flex items-center gap-1">
        <button className="btn btn-sm" onClick={() => { setPlaying(false); setStep(-1); }} title="Back to the case">
          ⏮
        </button>
        <button className="btn btn-sm" onClick={() => { setPlaying(false); setStep((s: number) => Math.max(-1, s - 1)); }} title="Previous move">
          ◀
        </button>
        <button
          className="btn btn-sm btn-primary !px-4"
          onClick={() => {
            if (!playing && step >= total - 1) setStep(-1);
            setPlaying(!playing);
          }}
        >
          {playing ? "Pause" : "Play"}
        </button>
        <button className="btn btn-sm" onClick={() => { setPlaying(false); setStep((s: number) => Math.min(total - 1, s + 1)); }} title="Next move">
          ▶
        </button>
        <select className="input !w-auto !py-1 text-xs ml-2" value={speed} onChange={(e) => setSpeed(Number(e.target.value))}>
          {[0.5, 0.75, 1, 1.5, 2].map((x) => (
            <option key={x} value={x}>
              {x}×
            </option>
          ))}
        </select>
      </div>
      <div className="text-[11px] text-muted tabular">
        move {Math.max(0, step + 1)} / {total}
      </div>
    </div>
  );
}

/** Player options for an alg set: stickering for LL sets, z2 for F2L (white cross on the bottom). */
export function playerOpts(setId: string): { stickering?: string; setupPrefix?: string } {
  if (setId === "oll") return { stickering: "OLL" };
  if (setId === "pll") return { stickering: "PLL" };
  if (setId === "zbll") return { stickering: "ZBLL" };
  if (setId === "f2l") return { setupPrefix: "z2" };
  return {};
}
