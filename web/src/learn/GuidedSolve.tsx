import { useGestures } from "../lib/gestures";
import { useCallback, useEffect, useMemo, useState, useRef } from "react";
import { applyAlg, solved, countMoves } from "../cube/cube.ts";
import { generateScramble } from "../lib/events";
import { beginnerSolve, STAGES, type Segment } from "./beginner";
import CubePlayer from "./CubePlayer";
import { IconRefresh } from "../components/Icons";

export default function GuidedSolve() {
  const [scramble, setScramble] = useState("");
  const [custom, setCustom] = useState("");
  const [idx, setIdx] = useState(-1);
  const [nonce, setNonce] = useState(0);
  const [tempo, setTempo] = useState(1);
  const [err, setErr] = useState("");

  const fresh = useCallback(async () => {
    setIdx(-1);
    setScramble(await generateScramble("333"));
  }, []);
  useEffect(() => {
    fresh();
  }, [fresh]);

  const segs: Segment[] = useMemo(() => {
    if (!scramble) return [];
    try {
      return beginnerSolve(applyAlg(solved(), scramble)).segments;
    } catch {
      return [];
    }
  }, [scramble]);
  const total = segs.reduce((a, s) => a + countMoves(s.alg), 0);
  const cur = idx >= 0 ? segs[idx] : null;
  const setup = useMemo(() => [scramble, ...segs.slice(0, Math.max(0, idx)).map((s) => s.alg)].join(" "), [scramble, segs, idx]);
  const stage = cur?.stage ?? 0;

  const go = useCallback((d: number) => setIdx((i) => Math.max(-1, Math.min(segs.length - 1, i + d))), [segs.length]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.key === "ArrowRight" || e.code === "Space") {
        e.preventDefault();
        go(1);
      } else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "r") setNonce((n) => n + 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [go]);

  // phones: swipe left = next step, right = back, tap = next
  const tapCard = useRef<HTMLDivElement>(null);
  useGestures(tapCard, { onTap: () => go(1), onSwipe: (d) => (d === "left" ? go(1) : d === "right" ? go(-1) : undefined) });

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 flex flex-col gap-3">
        <div className="text-sm text-muted">Scramble your cube with <b className="text-text">white on top and green in front</b>, then follow the solve one step at a time. Use the arrow keys or the buttons; press R to replay a step.</div>
        <div className="font-mono text-lg text-center">{scramble || "…"}</div>
        <div className="flex flex-wrap gap-2 justify-center">
          <button className="btn btn-sm" onClick={fresh}>
            <IconRefresh size={14} /> New scramble
          </button>
          <input className="input !w-80 font-mono text-sm" placeholder="…or paste your own scramble" value={custom} onChange={(e) => { setCustom(e.target.value); setErr(""); }} />
          <button
            className="btn btn-sm"
            disabled={!custom.trim()}
            onClick={() => {
              try {
                applyAlg(solved(), custom);
                setScramble(custom.trim());
                setIdx(-1);
              } catch {
                setErr("Couldn't read that scramble.");
              }
            }}
          >
            Use it
          </button>
        </div>
        {err && <div className="text-sm text-bad text-center">{err}</div>}
      </div>

      <div className="flex flex-wrap gap-1">
        {STAGES.map((s) => {
          const first = segs.findIndex((x) => x.stage === s.n);
          const done = stage > s.n || (idx === segs.length - 1 && segs.length > 0);
          return (
            <button key={s.n} className={`chip ${stage === s.n ? "chip-on" : done ? "!text-good !border-good/40" : ""}`} onClick={() => first >= 0 && setIdx(first)}>
              {s.n}. {s.short}
            </button>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-[320px_1fr] gap-4">
        <div className="card p-4 flex flex-col items-center gap-3">
          <CubePlayer setup={setup} alg={cur?.alg ?? ""} nonce={nonce} tempo={tempo} size={260} />
          <div className="flex gap-1 items-center">
            <button className="btn btn-sm" onClick={() => setIdx(-1)} title="Back to the scramble">
              ⏮
            </button>
            <button className="btn btn-sm" onClick={() => go(-1)}>
              ◀ Back
            </button>
            <button className="btn btn-sm btn-primary !px-4" onClick={() => go(1)} disabled={idx >= segs.length - 1}>
              Next ▶
            </button>
            <button className="btn btn-sm" onClick={() => setNonce((n) => n + 1)} title="Replay (R)">
              ↺
            </button>
          </div>
          <label className="text-xs text-muted flex items-center gap-2">
            speed
            <input type="range" min={0.5} max={3} step={0.25} value={tempo} onChange={(e) => setTempo(Number(e.target.value))} />
          </label>
          <div className="text-xs text-muted tabular">
            step {idx + 1} / {segs.length} · {total} moves in total
          </div>
        </div>

        <div className="flex flex-col gap-3 min-w-0">
          <div ref={tapCard} className="card p-5 min-h-36 touch-pan-y">
            {cur ? (
              <>
                <div className="label mb-1">
                  Step {cur.stage}: {STAGES[cur.stage - 1].title}
                </div>
                <div className="font-mono text-2xl text-accent mb-2 break-words">{cur.alg}</div>
                <div className="text-sm leading-relaxed">{cur.note}</div>
              </>
            ) : (
              <div className="text-sm text-muted">
                Ready? Your cube should match the 3D cube (white on top, green in front). Press <span className="kbd">→</span> or Next to start with the white cross.
              </div>
            )}
          </div>
          <div className="card p-2 max-h-96 overflow-auto">
            {segs.map((s, i) => (
              <button key={i} ref={i === idx ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined} onClick={() => setIdx(i)} className={`w-full text-left flex gap-3 items-baseline px-2 py-1.5 rounded-md text-sm ${i === idx ? "bg-accent/15" : i < idx ? "opacity-50 hover:opacity-80" : "hover:bg-white/5"}`}>
                <span className="text-xs text-muted w-4">{s.stage}</span>
                <span className="font-mono shrink-0">{s.alg}</span>
                <span className="text-xs text-muted truncate">{s.note}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
