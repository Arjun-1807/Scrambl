import { useGestures } from "../lib/gestures";
import { InlineLoader, Loader } from "../components/CubeLoader";
import PageTip from "../components/PageTip";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { solver } from "../lib/solverClient";
import { scrambleForCubie } from "../cube/solver333.ts";
import { CROSS_COLORS, standardFromRotated, viewAfterRotation, SLOT_ROT } from "../cube/orient.ts";
import { applyAlg, solved, type Cubie } from "../cube/cube.ts";
import { CubeNet, LLView } from "../cube/render";
import CubePlayer from "../learn/CubePlayer";
import { useKVValue, useSettings } from "../lib/store";
import { fmt } from "../lib/time";
import { IconChevronLeft, IconRefresh } from "../components/Icons";

interface Opts {
  colors: number[]; // allowed cross colors (face ids)
  moves: number[]; // allowed optimal lengths
  xcross: boolean;
  showImage: boolean;
  maxSolutions: number;
}
const DEFAULT: Opts = { colors: [0], moves: [5, 6], xcross: false, showImage: false, maxSolutions: 12 };

interface Problem {
  scramble: string;
  color: number;
  n: number;
  standard: Cubie;
}

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// the cross seen from above once the cube is turned over: centre, the four edges and their side stickers
const CROSS_MASK = Array.from({ length: 54 }, (_, i) => [1, 3, 4, 5, 7, 10, 19, 37, 46].includes(i));

/** After the solutions are shown: the chosen solution played from the scramble, then the cube turns over to show the finished cross. */
function SolvedCross({ problem, rot, solution, colorName, planned, nonce }: { problem: Problem; rot: string; solution: string; colorName: string; planned: number | null; nonce: number }) {
  const [settings] = useSettings();
  const end = applyAlg(solved(), `${problem.scramble} ${rot} ${solution} z2`);
  const moves = solution.trim().split(/\s+/).filter(Boolean).length;
  return (
    <div className="card p-4 flex flex-col sm:flex-row items-center gap-5 fade-in">
      <CubePlayer setup={`${problem.scramble} ${rot}`} alg={`${solution} z2`} nonce={nonce} size={200} tempo={1.2} />
      <div className="flex flex-col items-center sm:items-start gap-3">
        <div className="text-lg font-semibold text-good">
          ✓ {colorName} cross solved in {moves} move{moves === 1 ? "" : "s"}
        </div>
        <LLView state={end} size={120} mask={CROSS_MASK} colors={settings.cubeColors} />
        <div className="text-sm text-muted text-center sm:text-left max-w-72">
          {planned != null ? `Planned in ${fmt(planned, 2)}. ` : ""}Every edge sits next to its matching centre. The cube turns over at the end so you can see it. Tap another solution to watch that one.
        </div>
      </div>
    </div>
  );
}

export default function CrossTrainer() {
  const [opts, setOpts] = useKVValue<Opts>("crossTrainer", DEFAULT);
  const o = { ...DEFAULT, ...opts };
  const [settings] = useSettings();
  const [ready, setReady] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [loading, setLoading] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [solutions, setSolutions] = useState<{ color: number; rot: string; optimal: number; list: string[] }[]>([]);
  const [xcross, setXcross] = useState<{ slot: string; optimal: number; list: string[] }[] | null>(null);
  const [t0, setT0] = useState<number | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [history, setHistory] = useState<{ n: number; time: number }[]>([]);
  const [chosen, setChosen] = useState(0);
  const [replay, setReplay] = useState(0);
  const [planned, setPlanned] = useState<number | null>(null);
  const raf = useRef(0);

  useEffect(() => {
    solver.warmupCross().then(() => setReady(true));
  }, []);

  const next = useCallback(async () => {
    setLoading(true);
    setRevealed(false);
    setSolutions([]);
    setXcross(null);
    setChosen(0);
    setPlanned(null);
    setT0(null);
    setElapsed(0);
    const color = pick(o.colors.length ? o.colors : [0]);
    const n = pick(o.moves.length ? o.moves : [6]);
    const rot = CROSS_COLORS.find((c) => c.id === color)!.rot;
    const inFrame = await solver.crossState(n);
    const standard = standardFromRotated(inFrame, rot);
    const scramble = await scrambleForCubie(standard);
    setProblem({ scramble, color, n, standard });
    setLoading(false);
  }, [o.colors, o.moves]);

  useEffect(() => {
    if (ready) next();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (t0 == null) return;
    const tick = () => {
      setElapsed(performance.now() - t0);
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [t0]);

  const reveal = useCallback(async () => {
    if (!problem) return;
    if (t0 != null) {
      const t = performance.now() - t0;
      setElapsed(t);
      setHistory((h) => [...h, { n: problem.n, time: t }]);
      setPlanned(t);
    }
    setT0(null);
    setRevealed(true);
    // solutions for the trained color, plus every other color for colour-neutral comparison
    const out = [];
    for (const c of CROSS_COLORS) {
      const view = viewAfterRotation(problem.standard, c.rot);
      const r = await solver.solve(view, { cross: true, slots: [], maxSolutions: c.id === problem.color ? o.maxSolutions : 1 });
      out.push({ color: c.id, rot: c.rot, optimal: r.optimal, list: r.solutions });
    }
    setSolutions(out);
    if (o.xcross) {
      await solver.warmupF2L();
      const rot = CROSS_COLORS.find((c) => c.id === problem.color)!.rot;
      const res = [];
      for (let s = 0; s < 4; s++) {
        const full = [rot, SLOT_ROT[s]].filter(Boolean).join(" ");
        const view = viewAfterRotation(problem.standard, full);
        const r = await solver.solve(view, { cross: true, slots: [0], maxSolutions: 3, maxDepth: 12 });
        res.push({ slot: ["FR", "FL", "BL", "BR"][s], optimal: r.optimal, list: r.solutions.map((x) => `${SLOT_ROT[s] ? `(${SLOT_ROT[s]}) ` : ""}${x}`) });
      }
      setXcross(res.sort((a, b) => a.optimal - b.optimal));
    }
  }, [problem, t0, o.maxSolutions, o.xcross]);

  // keyboard: space = start planning timer / reveal, N or Enter = next
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat || !problem || loading) return;
        if (revealed) next();
        else if (t0 == null) setT0(performance.now());
        else reveal();
      } else if (e.key === "n" || e.key === "Enter") next();
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [problem, loading, revealed, t0, next, reveal]);

  // phones: tap the card = space, swipe left = next scramble
  const tapCard = useRef<HTMLDivElement>(null);
  useGestures(tapCard, {
    onTap: () => {
      if (!problem || loading) return;
      if (revealed) next();
      else if (t0 == null) setT0(performance.now());
      else reveal();
    },
    onSwipe: (d) => d === "left" && next(),
  });

  const toggle = (key: "colors" | "moves", v: number) => {
    const cur = o[key];
    const nextVals = cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v];
    if (nextVals.length) setOpts({ ...o, [key]: nextVals });
  };
  const trained = solutions.find((s) => s.color === problem?.color);
  const colorName = (id: number) => CROSS_COLORS.find((c) => c.id === id)?.name;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <PageTip id="cross" title="How the cross trainer works">
        Every scramble has a best cross of exactly the length you choose. Scramble your cube, use the <b>planning timer</b> to work out the whole cross in your head, then do it without pausing. Afterwards you can compare with the shortest solutions. Start with 4–5 moves and go up.
      </PageTip>
      <div className="flex items-center gap-3 max-sm:flex-col max-sm:items-start max-sm:gap-2">
        <Link to="/trainer" className="btn btn-ghost btn-sm max-sm:-ml-2">
          <IconChevronLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Cross trainer</h1>
          <div className="text-sm text-muted">Every scramble has an optimal cross of exactly the length you pick. Plan it in inspection, then compare with all optimal solutions.{" "}
            <Link to="/learn/f2l" className="text-accent whitespace-nowrap">
              New to this? Read the lesson
            </Link>
          </div>
        </div>
      </div>

      <div className="card p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-24">Cross color</span>
          {CROSS_COLORS.map((c) => (
            <button key={c.id} className={`chip ${o.colors.includes(c.id) ? "chip-on" : ""}`} onClick={() => toggle("colors", c.id)}>
              <span className="w-3 h-3 rounded-sm border border-black/40" style={{ background: settings.cubeColors[c.id] }} />
              {c.name}
            </button>
          ))}
          <button className="chip" onClick={() => setOpts({ ...o, colors: CROSS_COLORS.map((c) => c.id) })}>
            color neutral
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="label w-24">Moves</span>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <button key={n} className={`chip tabular ${o.moves.includes(n) ? "chip-on" : ""}`} onClick={() => toggle("moves", n)}>
              {n}
            </button>
          ))}
          <span className="text-xs text-muted ml-2">optimal cross length (HTM)</span>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={o.showImage} onChange={(e) => setOpts({ ...o, showImage: e.target.checked })} /> Show scramble image
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={o.xcross} onChange={(e) => setOpts({ ...o, xcross: e.target.checked })} /> Also find best XCross (first use builds tables, ~5 s)
          </label>
        </div>
      </div>

      <div ref={tapCard} className="card p-6 flex flex-col items-center gap-4 min-h-64 touch-pan-y">
        {!ready || (loading && !problem) ? (
          <Loader label="Preparing cross tables…" />
        ) : problem ? (
          <>
            <div className="text-xs text-muted">
              {colorName(problem.color)} cross · optimal {problem.n} move{problem.n > 1 ? "s" : ""}
            </div>
            <div className={`font-mono text-center text-xl md:text-2xl ${loading ? "opacity-40" : ""}`}>{problem.scramble}</div>
            {o.showImage && <CubeNet state={applyAlg(solved(), problem.scramble)} size={16} />}
            <div className="timer-digits text-6xl">{t0 != null || revealed ? fmt(elapsed, 2) : "—"}</div>
            <div className="flex gap-2">
              {!revealed && t0 == null && (
                <button className="btn" onClick={() => setT0(performance.now())}>
                  Start planning timer (space)
                </button>
              )}
              {!revealed && (
                <button className="btn btn-primary" onClick={reveal}>
                  Show solutions{t0 != null ? " (space)" : ""}
                </button>
              )}
              <button className="btn" onClick={next}>
                <IconRefresh size={14} /> Next {revealed ? "(space)" : "(N)"}
              </button>
            </div>
          </>
        ) : null}
      </div>

      {revealed && trained && trained.list.length > 0 && (
        <SolvedCross problem={problem!} rot={trained.rot} solution={trained.list[Math.min(chosen, trained.list.length - 1)]} colorName={colorName(problem!.color) ?? ""} planned={planned} nonce={replay} />
      )}

      {revealed && (
        <div className="grid md:grid-cols-[1fr_280px] gap-5 fade-in">
          <div className="card p-4">
            <div className="font-semibold mb-2">
              Optimal {colorName(problem!.color)} crosses ({trained?.optimal ?? "…"} moves)
            </div>
            {!trained && <div className="text-sm py-1"><InlineLoader label="Solving…" /></div>}
            <div className="flex flex-col gap-1">
              {trained?.list.map((s, i) => (
                <button
                  key={i}
                  className={`font-mono text-sm py-1 px-1.5 -mx-1.5 text-left rounded border-b border-line/40 hover:bg-panel2 ${i === chosen ? "bg-accent/10 text-text" : ""}`}
                  onClick={() => {
                    setChosen(i);
                    setReplay((n) => n + 1);
                  }}
                  title="Watch this solution"
                >
                  {trained.rot && <span className="text-accent">{trained.rot} </span>}
                  {s}
                  {i === chosen && <span className="text-xs text-muted font-sans ml-2">▶ shown above</span>}
                </button>
              ))}
            </div>
            {xcross && (
              <div className="mt-5">
                <div className="font-semibold mb-2">XCross (cross + one pair)</div>
                {xcross.map((x) => (
                  <div key={x.slot} className="mb-2">
                    <div className="text-xs text-muted">
                      {x.slot} slot · {x.optimal} moves
                    </div>
                    {x.list.slice(0, 2).map((s, i) => (
                      <div key={i} className="font-mono text-sm">
                        {trained?.rot && <span className="text-accent">{trained.rot} </span>}
                        {s}
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            )}
            {o.xcross && !xcross && <div className="text-sm mt-4"><InlineLoader label="Finding XCross solutions…" /></div>}
          </div>
          <div className="card p-4">
            <div className="font-semibold mb-2">Color neutrality</div>
            {solutions
              .slice()
              .sort((a, b) => a.optimal - b.optimal)
              .map((s) => (
                <div key={s.color} className="flex items-center gap-2 text-sm py-1">
                  <span className="w-3 h-3 rounded-sm" style={{ background: settings.cubeColors[s.color] }} />
                  <span className="flex-1">{colorName(s.color)}</span>
                  <span className="tabular">{s.optimal} moves</span>
                </div>
              ))}
            {history.length > 0 && (
              <div className="mt-4">
                <div className="label mb-1">Planning times</div>
                {history
                  .slice(-8)
                  .reverse()
                  .map((h, i) => (
                    <div key={i} className="flex justify-between text-sm text-muted">
                      <span>{h.n}-mover</span>
                      <span className="tabular">{fmt(h.time, 2)}</span>
                    </div>
                  ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

