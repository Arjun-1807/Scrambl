import { useEffect, useMemo, useState } from "react";
import { solved } from "../cube/cube.ts";
import { CubeNet } from "../cube/render";
import { CORNER_STICKERS, EDGE_STICKERS, DEFAULT_SCHEME, schemeLabels, SPEFFZ } from "./bldcore";
import { useScheme } from "./useBld";

const FACE = ["U", "R", "F", "D", "L", "B"];
function stickerName(i: number) {
  return `${FACE[Math.floor(i / 9)]} face`;
}

export default function SchemePage() {
  const [scheme, setScheme] = useScheme();
  const [sel, setSel] = useState<number | null>(null);
  const [mode, setMode] = useState<"edit" | "quiz">("edit");
  const labels = useMemo(() => schemeLabels(scheme), [scheme]);
  const state = useMemo(() => solved(), []);

  const type = sel == null ? null : CORNER_STICKERS.includes(sel) ? "corners" : EDGE_STICKERS.includes(sel) ? "edges" : null;
  const idx = sel == null || !type ? -1 : (type === "corners" ? CORNER_STICKERS : EDGE_STICKERS).indexOf(sel);

  function setLetter(letter: string) {
    if (!type || idx < 0) return;
    const L = letter.toUpperCase().slice(-1);
    if (!/^[A-Z0-9]$/.test(L)) return;
    const cur = scheme[type].split("");
    const clash = cur.indexOf(L);
    if (clash >= 0 && clash !== idx) cur[clash] = cur[idx]; // swap to keep letters unique
    cur[idx] = L;
    setScheme({ ...scheme, [type]: cur.join("") });
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex gap-2">
        <button className={`chip ${mode === "edit" ? "chip-on" : ""}`} onClick={() => setMode("edit")}>
          Edit scheme
        </button>
        <button className={`chip ${mode === "quiz" ? "chip-on" : ""}`} onClick={() => setMode("quiz")}>
          Learn it (sticker quiz)
        </button>
      </div>
      {mode === "edit" ? (
        <div className="grid lg:grid-cols-[auto_1fr] gap-6 items-start">
          <div className="card p-4">
            <CubeNet state={state} size={34} labels={labels} highlight={sel != null ? [sel] : []} onSticker={(i) => setSel(i)} />
          </div>
          <div className="card p-4 flex flex-col gap-4">
            <div className="text-sm text-muted">
              The default is <b>Speffz</b>: letters go clockwise around each face starting top-left, faces in the order U, L, F, R, B, D. Click any sticker to change its letter. Changing a letter to one that is already used swaps the two.
            </div>
            {sel != null && type ? (
              <div className="flex items-center gap-3">
                <div className="text-sm">
                  {type === "corners" ? "Corner" : "Edge"} sticker on the {stickerName(sel)}:
                </div>
                <input className="input !w-20 text-center text-xl font-bold uppercase" value={scheme[type][idx]} onChange={(e) => setLetter(e.target.value)} autoFocus />
              </div>
            ) : (
              <div className="text-sm text-muted">{sel != null ? "Centers have no letter." : "Select a sticker."}</div>
            )}
            <div className="flex flex-col gap-1 font-mono text-sm">
              <div>
                <span className="text-muted">corners </span>
                {scheme.corners}
              </div>
              <div>
                <span className="text-muted">edges&nbsp;&nbsp; </span>
                {scheme.edges}
              </div>
            </div>
            <div className="flex gap-2">
              <button className="btn btn-sm" onClick={() => setScheme(DEFAULT_SCHEME)}>
                Reset to Speffz
              </button>
              <button
                className="btn btn-sm"
                onClick={() => navigator.clipboard.writeText(`corners: ${scheme.corners}\nedges: ${scheme.edges}`)}
              >
                Copy scheme
              </button>
            </div>
            <ImportScheme onImport={(s) => setScheme(s)} />
          </div>
        </div>
      ) : (
        <Quiz labels={labels} />
      )}
    </div>
  );
}

function ImportScheme({ onImport }: { onImport: (s: { corners: string; edges: string }) => void }) {
  const [c, setC] = useState("");
  const [e, setE] = useState("");
  const valid = (x: string) => x.length === 24 && new Set(x).size === 24;
  return (
    <div className="flex flex-col gap-2 border-t border-line pt-3">
      <div className="text-sm font-medium">Paste a full scheme (24 letters each, Speffz sticker order)</div>
      <input className="input font-mono uppercase text-sm" placeholder={`corners: ${SPEFFZ}`} value={c} onChange={(x) => setC(x.target.value.toUpperCase().replace(/\s/g, ""))} />
      <input className="input font-mono uppercase text-sm" placeholder={`edges: ${SPEFFZ}`} value={e} onChange={(x) => setE(x.target.value.toUpperCase().replace(/\s/g, ""))} />
      <button className="btn btn-sm self-start" disabled={!valid(c) || !valid(e)} onClick={() => onImport({ corners: c, edges: e })}>
        Apply
      </button>
    </div>
  );
}

function Quiz({ labels }: { labels: (string | null)[] }) {
  const state = useMemo(() => solved(), []);
  const all = useMemo(() => [...CORNER_STICKERS, ...EDGE_STICKERS], []);
  const [which, setWhich] = useState<"both" | "corners" | "edges">("both");
  const pool = which === "corners" ? CORNER_STICKERS : which === "edges" ? EDGE_STICKERS : all;
  const [target, setTarget] = useState(() => pool[Math.floor(Math.random() * pool.length)]);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0 });
  const [t0, setT0] = useState(performance.now());
  const [times, setTimes] = useState<number[]>([]);

  const nextTarget = () => {
    setTarget(pool[Math.floor(Math.random() * pool.length)]);
    setAnswer("");
    setT0(performance.now());
  };
  useEffect(nextTarget, [which]); // eslint-disable-line react-hooks/exhaustive-deps

  function submit(letter: string) {
    const ok = letter.toUpperCase() === labels[target];
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1 }));
    if (ok) setTimes((t) => [...t.slice(-19), performance.now() - t0]);
    setFeedback(ok ? "✓" : `✗ it was ${labels[target]}`);
    setTimeout(() => setFeedback(null), 900);
    nextTarget();
  }
  const avg = times.length ? times.reduce((a, b) => a + b, 0) / times.length / 1000 : 0;

  return (
    <div className="card p-6 flex flex-col items-center gap-4">
      <div className="flex gap-2">
        {(["both", "corners", "edges"] as const).map((w) => (
          <button key={w} className={`chip ${which === w ? "chip-on" : ""}`} onClick={() => setWhich(w)}>
            {w}
          </button>
        ))}
      </div>
      <div className="text-sm text-muted">Which letter is the highlighted sticker? Type it.</div>
      <CubeNet state={state} size={30} highlight={[target]} />
      <input
        className="input !w-24 text-center text-2xl font-bold uppercase"
        autoFocus
        value={answer}
        onChange={(e) => {
          const v = e.target.value.slice(-1);
          setAnswer(v);
          if (v) submit(v);
        }}
      />
      <div className="h-6 text-lg">{feedback}</div>
      <div className="text-sm text-muted tabular">
        {score.right}/{score.total} correct · avg {avg.toFixed(2)}s per sticker
      </div>
    </div>
  );
}
