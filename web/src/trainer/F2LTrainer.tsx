import { useGestures } from "../lib/gestures";
import PageTip from "../components/PageTip";
import { useCallback, useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { solver } from "../lib/solverClient";
import { scrambleForCubie } from "../cube/solver333.ts";
import { standardFromRotated, viewAfterRotation, SLOT_ROT } from "../cube/orient.ts";
import { applyAlg, solved, fromCubie, type Cubie } from "../cube/cube.ts";
import { CubeNet, IsoCube } from "../cube/render";
import { useKVValue, useSettings } from "../lib/store";
import { fmt } from "../lib/time";
import { IconChevronLeft, IconRefresh } from "../components/Icons";
import { f2lMask } from "./sets";

const SLOT_NAMES = ["FR", "FL", "BL", "BR"];
const FACES = ["U", "R", "F", "D", "L", "B"];
const MOVE_PRESETS: Record<string, string[]> = { RU: ["R", "U"], RUF: ["R", "U", "F"], RUL: ["R", "U", "L"], RUFL: ["R", "U", "F", "L"], All: FACES };

interface Opts {
  slots: number[];
  otherSlots: "solved" | "random";
  pieces: "top" | "anywhere";
  faces: string[];
  crossColor: "white" | "yellow";
  showImage: boolean;
  extra: number;
}
const DEFAULT: Opts = { slots: [0, 1, 2, 3], otherSlots: "solved", pieces: "anywhere", faces: ["R", "U", "F", "L"], crossColor: "white", showImage: true, extra: 1 };

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export default function F2LTrainer() {
  const [stored, setOpts] = useKVValue<Opts>("f2lTrainer", DEFAULT);
  const o = { ...DEFAULT, ...stored };
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<{ scramble: string; slot: number; frame: Cubie } | null>(null);
  const [loading, setLoading] = useState(false);
  const [sol, setSol] = useState<{ optimal: number; list: string[] } | null>(null);
  const [solving, setSolving] = useState(false);
  const [t0, setT0] = useState<number | null>(null);
  const [time, setTime] = useState<number | null>(null);
  const crossRot = o.crossColor === "white" ? "z2" : "";
  const [settings] = useSettings();
  // frame faces -> real colors (white cross on bottom = z2: U<->D, R<->L)
  const frameColors = o.crossColor === "white" ? [3, 4, 2, 0, 1, 5].map((f) => settings.cubeColors[f]) : settings.cubeColors;

  useEffect(() => {
    solver.warmupF2L().then(() => setReady(true));
  }, []);

  const next = useCallback(async () => {
    setLoading(true);
    setSol(null);
    setTime(null);
    const slot = pick(o.slots.length ? o.slots : [0]);
    const frame = await solver.f2lState({ slot, otherSlots: o.otherSlots, pieces: o.pieces });
    const scramble = await scrambleForCubie(standardFromRotated(frame, crossRot));
    setProblem({ scramble, slot, frame });
    setLoading(false);
    setT0(performance.now());
  }, [o.slots, o.otherSlots, o.pieces, crossRot]);

  useEffect(() => {
    if (ready) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  const reveal = useCallback(async () => {
    if (!problem) return;
    if (t0 != null) setTime(performance.now() - t0);
    setT0(null);
    setSolving(true);
    const view = viewAfterRotation(problem.frame, SLOT_ROT[problem.slot]);
    const moves = o.faces.flatMap((f) => [f, f + "2", f + "'"]);
    const slots = o.otherSlots === "solved" ? [0, 1, 2, 3] : [0];
    let r = await solver.solve(view, { cross: true, slots, moves, maxSolutions: 12, extraDepth: o.extra, maxDepth: 16, nodeLimit: 20_000_000 });
    if (!r.solutions.length) r = await solver.solve(view, { cross: true, slots, maxSolutions: 12, extraDepth: o.extra, maxDepth: 16 });
    // drop solutions that only differ by a trailing U turn
    const list = r.solutions.filter((s) => !/^U/.test(s.split(" ").at(-1) ?? ""));
    setSol({ optimal: r.optimal, list });
    setSolving(false);
  }, [problem, t0, o.faces, o.otherSlots, o.extra]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat || loading || !problem) return;
        if (sol) next();
        else reveal();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [loading, problem, sol, next, reveal]);

  // phones: tap the card = space (reveal, then next), swipe left = next case
  const tapCard = useRef<HTMLDivElement>(null);
  useGestures(tapCard, {
    onTap: () => {
      if (loading || !problem) return;
      if (sol) next();
      else reveal();
    },
    onSwipe: (d) => d === "left" && next(),
  });

  const frameState = problem ? fromCubie(problem.frame) : null;
  const prefix = (problem ? [crossRot, SLOT_ROT[problem.slot]].filter(Boolean).join(" ") : "");

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <PageTip id="f2l-solver" title="How the F2L trainer works">
        It sets up an F2L situation (the cross and other slots done) for the slot you choose. Solve that pair your way, then reveal the shortest solutions to see if there's a better one. The defaults are a good start; change the options later.
      </PageTip>
      <div className="flex items-center gap-3">
        <Link to="/trainer" className="btn btn-ghost btn-sm">
          <IconChevronLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Advanced F2L</h1>
          <div className="text-sm text-muted">Random F2L situations with the cross solved. Find the most efficient way to solve the pair, then compare with optimal solutions in your move set.{" "}
            <Link to="/learn/f2l" className="text-accent whitespace-nowrap">
              New to F2L? Read the lesson →
            </Link>
          </div>
        </div>
      </div>

      <div className="card p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-28">Target slot</span>
          {SLOT_NAMES.map((n, i) => (
            <button key={n} className={`chip ${o.slots.includes(i) ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, slots: o.slots.includes(i) ? o.slots.filter((x) => x !== i) : [...o.slots, i] })}>
              {n}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-28">Pieces</span>
          <button className={`chip ${o.pieces === "top" ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, pieces: "top" })}>
            Both in U layer
          </button>
          <button className={`chip ${o.pieces === "anywhere" ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, pieces: "anywhere" })}>
            Anywhere (incl. stuck in slots)
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-28">Other slots</span>
          <button className={`chip ${o.otherSlots === "solved" ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, otherSlots: "solved" })}>
            Solved (must stay solved)
          </button>
          <button className={`chip ${o.otherSlots === "random" ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, otherSlots: "random" })}>
            Unsolved (free to use)
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-28">Move set</span>
          {FACES.map((f) => (
            <button key={f} className={`chip ${o.faces.includes(f) ? "chip-on" : ""}`} onClick={() => setOpts({ ...o, faces: o.faces.includes(f) ? o.faces.filter((x) => x !== f) : [...o.faces, f] })}>
              {f}
            </button>
          ))}
          <span className="mx-1 text-line">|</span>
          {Object.entries(MOVE_PRESETS).map(([k, v]) => (
            <button key={k} className="chip" onClick={() => setOpts({ ...o, faces: v })}>
              {k}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm">
          <label className="flex items-center gap-2">
            Cross on bottom:
            <select className="input !w-auto !py-1" value={o.crossColor} onChange={(e) => setOpts({ ...o, crossColor: e.target.value as "white" | "yellow" })}>
              <option value="white">White</option>
              <option value="yellow">Yellow</option>
            </select>
          </label>
          <label className="flex items-center gap-2">
            Show solutions up to optimal +
            <select className="input !w-auto !py-1" value={o.extra} onChange={(e) => setOpts({ ...o, extra: Number(e.target.value) })}>
              {[0, 1, 2].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={o.showImage} onChange={(e) => setOpts({ ...o, showImage: e.target.checked })} /> Show case image
          </label>
        </div>
      </div>

      <div ref={tapCard} className="card p-6 flex flex-col items-center gap-4 touch-pan-y">
        {!ready ? (
          <div className="text-muted animate-pulse py-10 text-center">
            Building F2L pruning tables (only once per visit, a few seconds)…
          </div>
        ) : problem ? (
          <>
            <div className="text-xs text-muted">
              Solve the {SLOT_NAMES[problem.slot]} pair · {o.crossColor} cross on bottom
            </div>
            <div className={`font-mono text-center text-xl md:text-2xl ${loading ? "opacity-40" : ""}`}>{problem.scramble}</div>
            {o.showImage && frameState && (
              <div className="flex gap-6 items-center flex-wrap justify-center">
                <IsoCube colors={frameColors} state={applyAlg(frameState, SLOT_ROT[problem.slot] || "")} size={150} mask={f2lMask(applyAlg(frameState, SLOT_ROT[problem.slot] || ""))} />
                <CubeNet state={applyAlg(solved(), problem.scramble)} size={13} />
              </div>
            )}
            <div className="flex gap-2 items-center">
              {!sol && (
                <button className="btn btn-primary" disabled={solving} onClick={reveal}>
                  {solving ? "Solving…" : "Show solutions (space)"}
                </button>
              )}
              <button className="btn" onClick={next} disabled={loading}>
                <IconRefresh size={14} /> Next {sol ? "(space)" : ""}
              </button>
              {time != null && <span className="text-muted tabular text-sm">thinking time {fmt(time, 2)}</span>}
            </div>
            {o.showImage && <div className="text-xs text-muted">Image is shown from the angle of the solution ({prefix || "no rotation"}); grey = last layer.</div>}
          </>
        ) : (
          <div className="text-muted animate-pulse py-10">Generating…</div>
        )}
      </div>

      {sol && (
        <div className="card p-4 fade-in">
          <div className="font-semibold mb-2">
            Solutions · optimal {sol.optimal} moves {o.otherSlots === "solved" ? "(keeping other slots solved)" : ""}
          </div>
          {sol.list.length === 0 && <div className="text-sm text-muted">No solution found in this move set within the search limit. Try allowing more faces.</div>}
          {sol.list.map((s, i) => (
            <div key={i} className="font-mono text-sm py-1 border-b border-line/40 flex gap-3">
              <span className="flex-1">
                {prefix && <span className="text-accent">{prefix} </span>}
                {s}
              </span>
              <span className="text-xs text-muted">{s.split(" ").length}m</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
