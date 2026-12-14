import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import FingertrickPanel, { FingertrickLine, HandLegend } from "./FingertrickPanel";
import { LESSONS, TRIGGERS, fingertricks, ergonomics } from "./fingertricks";
import { IconChevronLeft } from "../components/Icons";

type Tab = "lessons" | "triggers" | "analyse" | "metronome";

export default function FingertricksPage() {
  const [tab, setTab] = useState<Tab>("lessons");
  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 flex flex-col gap-5">
      <div className="flex items-center gap-3">
        <Link to="/trainer" className="btn btn-ghost btn-sm !px-2">
          <IconChevronLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Fingertricks</h1>
          <div className="text-sm text-muted">Which finger does which move, how to hold the cube, and drills to make algs flow.</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {(
          [
            ["lessons", "Techniques"],
            ["triggers", "Trigger drills"],
            ["analyse", "Analyse any alg"],
            ["metronome", "Metronome"],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button key={t} className={`chip ${tab === t ? "chip-on" : ""}`} onClick={() => setTab(t)}>
            {l}
          </button>
        ))}
      </div>
      <div className="card p-3 text-xs text-muted flex flex-col gap-2">
        <div>
          The finger codes are <b className="text-text">R/L</b> = right/left hand + <b className="text-text">W</b> wrist, <b className="text-text">I</b> index, <b className="text-text">M</b> middle, <b className="text-text">R</b> ring, <b className="text-text">T</b> thumb (e.g. <span className="font-mono">RI</span> = right index, <span className="font-mono">LW↓</span> = left wrist down). Suggestions are generated from standard technique and ranked by effort; several options are shown when they're close. Hover or click a move for a full description. Turn on the <b className="text-text">✋ Fingertricks</b> toggle while training to see them during practice.
        </div>
        <HandLegend />
      </div>
      {tab === "lessons" && <Lessons />}
      {tab === "triggers" && <Triggers />}
      {tab === "analyse" && <Analyse />}
      {tab === "metronome" && <Metronome />}
    </div>
  );
}

function Lessons() {
  const [open, setOpen] = useState<string | null>("grip");
  return (
    <div className="flex flex-col gap-2">
      {LESSONS.map((l) => (
        <div key={l.id} className="card">
          <button className="w-full flex items-center gap-3 p-4 text-left" onClick={() => setOpen(open === l.id ? null : l.id)}>
            <span className="font-semibold flex-1">{l.title}</span>
            <span className="font-mono text-sm text-muted">{l.moves}</span>
            <span className="text-muted">{open === l.id ? "−" : "+"}</span>
          </button>
          {open === l.id && (
            <div className="px-4 pb-4 flex flex-col gap-3 fade-in">
              <p className="text-sm text-muted leading-relaxed">{l.body}</p>
              <ul className="list-disc pl-5 text-sm text-muted">
                {l.tips.map((t) => (
                  <li key={t}>{t}</li>
                ))}
              </ul>
              <div className="label">
                Practice: <span className="font-mono normal-case text-text">{l.drill}</span>
              </div>
              <FingertrickPanel alg={l.drill} />
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Triggers() {
  const [sel, setSel] = useState(TRIGGERS[0].alg);
  return (
    <div className="grid md:grid-cols-[260px_1fr] gap-4">
      <div className="flex flex-col gap-1">
        {TRIGGERS.map((t) => (
          <button key={t.name} className={`card px-3 py-2 text-left ${sel === t.alg ? "!border-accent" : "hover:border-line"}`} onClick={() => setSel(t.alg)}>
            <div className="text-sm font-medium">{t.name}</div>
            <div className="font-mono text-xs text-muted">{t.alg}</div>
          </button>
        ))}
      </div>
      <div className="card p-4">
        <FingertrickPanel alg={sel} />
      </div>
    </div>
  );
}

function Analyse() {
  const [text, setText] = useState("R U R' U' R' F R2 U' R' U' R U R' F'");
  const [alg, setAlg] = useState(text);
  const [compare, setCompare] = useState("");
  const valid = useMemo(() => fingertricks(alg, 1).length > 0, [alg]);
  const a = ergonomics(alg);
  const b = compare.trim() ? ergonomics(compare) : null;
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 flex flex-col gap-3">
        <div className="text-sm text-muted">Paste any 3x3 alg to see how to finger it, step through it in 3D, and compare it with another alg.</div>
        <div className="flex gap-2">
          <input className="input font-mono" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setAlg(text)} />
          <button className="btn btn-primary" onClick={() => setAlg(text)}>
            Analyse
          </button>
        </div>
        <div className="flex gap-2 items-center">
          <input className="input font-mono text-sm" placeholder="Optional: another alg to compare" value={compare} onChange={(e) => setCompare(e.target.value)} />
        </div>
        {b && a && (
          <div className="grid grid-cols-2 gap-3 text-sm">
            {[
              ["This alg", a],
              ["Comparison", b],
            ].map(([n, e]) => {
              const x = e as NonNullable<typeof a>;
              return (
                <div key={n as string} className="card p-3">
                  <div className="text-muted text-xs">{n as string}</div>
                  <div className="text-xl font-bold">{x.score}</div>
                  <div className="text-xs text-muted">
                    smoothness · {x.tps} moves · {x.regrips} regrips
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
      <div className="card p-4">{valid ? <FingertrickPanel alg={alg} /> : <div className="text-bad text-sm">Couldn't parse that alg.</div>}</div>
    </div>
  );
}

function beep(ctx: AudioContext, high: boolean) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.frequency.value = high ? 1320 : 880;
  g.gain.setValueAtTime(0.15, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.06);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + 0.07);
}

function Metronome() {
  const [alg, setAlg] = useState("R U R' U' R' F R F'");
  const [tps, setTps] = useState(3);
  const [running, setRunning] = useState(false);
  const [i, setI] = useState(-1);
  const [loops, setLoops] = useState(0);
  const ctx = useRef<AudioContext | null>(null);
  const v = useMemo(() => fingertricks(alg, 1)[0], [alg]);
  const n = v?.steps.length ?? 0;

  useEffect(() => {
    if (!running || !n) return;
    if (!ctx.current) ctx.current = new AudioContext();
    let k = -1;
    const id = setInterval(() => {
      k = (k + 1) % n;
      if (k === 0) setLoops((l) => l + 1);
      setI(k);
      beep(ctx.current!, k === 0);
    }, 1000 / tps);
    return () => clearInterval(id);
  }, [running, tps, n]);

  return (
    <div className="card p-5 flex flex-col gap-4">
      <div className="text-sm text-muted">
        Execute one move per beep (the high beep is the first move). Start slow enough to do it without pauses, then raise the speed. Smooth at a steady pace is faster than fast with pauses.
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <input className="input font-mono flex-1 min-w-64" value={alg} onChange={(e) => { setAlg(e.target.value); setRunning(false); }} />
        <select className="input !w-auto" onChange={(e) => e.target.value && setAlg(e.target.value)} value="">
          <option value="">Triggers…</option>
          {TRIGGERS.map((t) => (
            <option key={t.name} value={t.alg}>
              {t.name}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-center gap-3">
        <span className="text-sm">Speed</span>
        <input type="range" min={1} max={10} step={0.5} value={tps} onChange={(e) => setTps(Number(e.target.value))} className="flex-1 max-w-80" />
        <span className="tabular text-sm w-28">{tps} moves/s</span>
        <button
          className="btn btn-primary"
          disabled={!n}
          onClick={() => {
            setRunning(!running);
            setI(-1);
            setLoops(0);
          }}
        >
          {running ? "Stop" : "Start"}
        </button>
      </div>
      {v && <FingertrickLine steps={v.steps} active={i} />}
      <div className="text-center min-h-6">
        {i >= 0 && v && (
          <>
            <span className="font-mono font-bold text-2xl mr-3">{v.steps[i].move}</span>
            <span className="text-sm text-muted">{v.steps[i].tech.text}</span>
          </>
        )}
      </div>
      <div className="text-xs text-muted text-center tabular">
        {running ? `repetition ${loops}` : n ? `${n} moves · one repetition takes ${(n / tps).toFixed(1)}s at this speed` : "Couldn't parse that alg."}
      </div>
    </div>
  );
}
