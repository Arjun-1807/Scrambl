import { useCallback, useEffect, useMemo, useState } from "react";
import { CORNER_STICKERS, EDGE_STICKERS, letterFor, pieceOfSticker } from "./bldcore";
import { commTables, opEdgeAlg, opCornerAlg, m2Alg, M2_SPECIAL, M2_PARITY } from "./plan";
import { useScheme, usePairImages, pairWord } from "./useBld";
import { useResults } from "../trainer/progress";
import { fmt } from "../lib/time";
import { countMoves, expandAlg } from "../cube/cube.ts";
import { T_PERM, Y_MOD } from "./exec";

type Tab = "c3" | "e3" | "m2" | "op" | "drill";
const TABS: [Tab, string][] = [
  ["c3", "3-style corners (UFR)"],
  ["e3", "3-style edges (UF)"],
  ["m2", "M2 edges (DF)"],
  ["op", "Old Pochmann"],
  ["drill", "Commutator drill"],
];

export default function AlgsPage() {
  const [tab, setTab] = useState<Tab>("c3");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2">
        {TABS.map(([t, l]) => (
          <button key={t} className={`chip ${tab === t ? "chip-on" : ""}`} onClick={() => setTab(t)}>
            {l}
          </button>
        ))}
      </div>
      {tab === "c3" && <CommTable type="corner" />}
      {tab === "e3" && <CommTable type="edge" />}
      {tab === "m2" && <M2Table />}
      {tab === "op" && <OPTable />}
      {tab === "drill" && <CommDrill />}
    </div>
  );
}

function targetsFor(type: "corner" | "edge") {
  const buf = type === "corner" ? 8 : 7;
  const list = type === "corner" ? CORNER_STICKERS : EDGE_STICKERS;
  return list.filter((s) => pieceOfSticker(type, s) !== pieceOfSticker(type, buf));
}

function CommTable({ type }: { type: "corner" | "edge" }) {
  const [scheme] = useScheme();
  const [images] = usePairImages();
  const targets = targetsFor(type);
  const [first, setFirst] = useState(targets[0]);
  const table = type === "corner" ? commTables.corners : commTables.edges;
  const { stats } = useResults(type === "corner" ? "comm-c" : "comm-e");
  const L = (s: number) => letterFor(scheme, s);
  return (
    <div className="flex flex-col gap-3">
      <div className="text-sm text-muted">
        Computer-generated commutators ({type === "corner" ? "378" : "440"} cases), each verified to cycle buffer → first letter → second letter. Notation: <span className="font-mono">[A, B] = A B A' B'</span> and <span className="font-mono">[S: X] = S X S'</span>. Choose the first letter:
      </div>
      <div className="flex flex-wrap gap-1">
        {targets.map((t) => (
          <button key={t} className={`chip !px-2.5 font-mono ${first === t ? "chip-on" : ""}`} onClick={() => setFirst(t)}>
            {L(t)}
          </button>
        ))}
      </div>
      <div className="grid md:grid-cols-2 gap-2">
        {targets
          .filter((t) => pieceOfSticker(type, t) !== pieceOfSticker(type, first))
          .map((t) => {
            const key = `${first}-${t}`;
            const alg = table[key];
            const pair = L(first) + L(t);
            const s = stats[key];
            return (
              <div key={t} className="card px-3 py-2 flex items-center gap-3">
                <span className="font-mono font-bold text-lg w-8">{pair}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-mono text-sm truncate" title={alg}>
                    {alg}
                  </div>
                  <div className="text-[11px] text-muted">
                    {pairWord(images, pair)} · {alg ? countMoves(alg) : "?"} moves {s ? `· drill avg ${fmt(s.avg, 2)}` : ""}
                  </div>
                </div>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function M2Table() {
  const [scheme] = useScheme();
  const L = (s: number) => letterFor(scheme, s);
  const targets = EDGE_STICKERS.filter((s) => pieceOfSticker("edge", s) !== pieceOfSticker("edge", 28));
  return (
    <div className="flex flex-col gap-3">
      <div className="card p-4 text-sm text-muted">
        Buffer <b className="text-text">DF</b> ({L(28)}), helper <b className="text-text">UB</b> ({L(1)}). For each letter: do the setup, <span className="font-mono">M2</span>, undo the setup. The M-slice targets {L(7)}, {L(34)}, {L(19)} and {L(52)} have special algs. When one of them is the <b className="text-text">second letter of a pair</b>, use the alg of its mate instead ({L(7)}↔{L(34)}, {L(19)}↔{L(52)}), because the M-slice is upside down at that point. Odd number of targets: finish edges with the parity alg <span className="font-mono text-text">{M2_PARITY}</span> before corners.
      </div>
      <div className="grid md:grid-cols-2 gap-2">
        {targets.map((t) => (
          <div key={t} className="card px-3 py-2 flex items-center gap-3">
            <span className="font-mono font-bold text-lg w-6">{L(t)}</span>
            <span className="font-mono text-sm flex-1">{m2Alg(t, 0)}</span>
            {t in M2_SPECIAL && <span className="text-[11px] text-warn">special</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function OPTable() {
  const [scheme] = useScheme();
  const L = (s: number) => letterFor(scheme, s);
  const edges = EDGE_STICKERS.filter((s) => pieceOfSticker("edge", s) !== pieceOfSticker("edge", 5));
  const corners = CORNER_STICKERS.filter((s) => pieceOfSticker("corner", s) !== pieceOfSticker("corner", 0));
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-col gap-1">
        <div>
          <b className="text-text">Edges</b>: buffer UR ({L(5)}), swap with UL ({L(3)}) using the T-perm <span className="font-mono text-text">{T_PERM}</span>.
        </div>
        <div>
          <b className="text-text">Corners</b>: buffer UBL ({L(0)}), swap with RDF ({L(15)}) using the modified Y-perm <span className="font-mono text-text">{Y_MOD}</span>.
        </div>
        <div>
          Each target: setup, swap alg, undo setup. Do edges first. With an odd number of edge targets the T-perms also swap UFR and UBR, so in your corner memo swap the letters of those two corners ({L(8)}↔{L(2)}, {L(9)}↔{L(45)}, {L(20)}↔{L(11)}). The memo trainer already does this for you.
        </div>
      </div>
      <div className="grid lg:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <div className="label">Edges</div>
          {edges.map((t) => (
            <div key={t} className="card px-3 py-1.5 flex gap-3 items-center">
              <span className="font-mono font-bold w-6">{L(t)}</span>
              <span className="font-mono text-sm">{setupOf(opEdgeAlg(t))}</span>
            </div>
          ))}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="label">Corners</div>
          {corners.map((t) => (
            <div key={t} className="card px-3 py-1.5 flex gap-3 items-center">
              <span className="font-mono font-bold w-6">{L(t)}</span>
              <span className="font-mono text-sm">{setupOf(opCornerAlg(t))}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function setupOf(conj: string) {
  const m = /^\[(.*?):/.exec(conj);
  return m ? `${m[1]}  →  swap  →  undo` : "swap (no setup)";
}

function CommDrill() {
  const [scheme] = useScheme();
  const [images] = usePairImages();
  const [type, setType] = useState<"corner" | "edge">("corner");
  const targets = useMemo(() => targetsFor(type), [type]);
  const [firsts, setFirsts] = useState<number[]>([]);
  const { stats, add } = useResults(type === "corner" ? "comm-c" : "comm-e");
  const table = type === "corner" ? commTables.corners : commTables.edges;
  const [cur, setCur] = useState<[number, number] | null>(null);
  const [t0, setT0] = useState(0);
  const [revealed, setRevealed] = useState<number | null>(null);
  const L = (s: number) => letterFor(scheme, s);

  const next = useCallback(() => {
    const fs = firsts.length ? firsts : targets;
    for (let k = 0; k < 100; k++) {
      const a = fs[Math.floor(Math.random() * fs.length)];
      const b = targets[Math.floor(Math.random() * targets.length)];
      if (pieceOfSticker(type, a) === pieceOfSticker(type, b)) continue;
      setCur([a, b]);
      setRevealed(null);
      setT0(performance.now());
      return;
    }
  }, [firsts, targets, type]);

  useEffect(next, [type]); // eslint-disable-line react-hooks/exhaustive-deps

  const stop = useCallback(() => {
    if (!cur) return;
    if (revealed == null) {
      const t = performance.now() - t0;
      setRevealed(t);
      add(`${cur[0]}-${cur[1]}`, Math.round(t), "drill");
    } else next();
  }, [cur, revealed, t0, add, next]);

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.code === "Space" && !e.repeat) {
        e.preventDefault();
        stop();
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [stop]);

  const slowest = Object.entries(stats)
    .sort((a, b) => b[1].avg - a[1].avg)
    .slice(0, 8);

  return (
    <div className="grid md:grid-cols-[1fr_300px] gap-4">
      <div className="card p-8 flex flex-col items-center gap-4 min-h-80 justify-center">
        <div className="flex gap-2">
          <button className={`chip ${type === "corner" ? "chip-on" : ""}`} onClick={() => setType("corner")}>
            Corners
          </button>
          <button className={`chip ${type === "edge" ? "chip-on" : ""}`} onClick={() => setType("edge")}>
            Edges
          </button>
        </div>
        {cur && (
          <>
            <div className="font-mono font-bold text-7xl">{L(cur[0]) + L(cur[1])}</div>
            <div className="text-muted">{pairWord(images, L(cur[0]) + L(cur[1]))}</div>
            {revealed != null ? (
              <div className="flex flex-col items-center gap-2 fade-in">
                <div className="timer-digits text-4xl">{fmt(revealed, 2)}</div>
                <div className="font-mono text-lg">{table[`${cur[0]}-${cur[1]}`]}</div>
                <div className="font-mono text-xs text-muted">{expandAlg(table[`${cur[0]}-${cur[1]}`] ?? "").join(" ")}</div>
                <button className="btn btn-primary mt-2" onClick={next}>
                  Next (space)
                </button>
              </div>
            ) : (
              <div className="text-sm text-muted">
                Execute the commutator, then press <span className="kbd">space</span>
              </div>
            )}
          </>
        )}
      </div>
      <div className="card p-4 flex flex-col gap-3">
        <div className="text-sm font-semibold">Only first letters (optional)</div>
        <div className="flex flex-wrap gap-1">
          {targets.map((t) => (
            <button key={t} className={`chip !px-2 font-mono ${firsts.includes(t) ? "chip-on" : ""}`} onClick={() => setFirsts(firsts.includes(t) ? firsts.filter((x) => x !== t) : [...firsts, t])}>
              {L(t)}
            </button>
          ))}
        </div>
        <div className="text-sm font-semibold mt-2">Slowest pairs</div>
        {slowest.length === 0 && <div className="text-xs text-muted">Drill some pairs to see stats.</div>}
        {slowest.map(([k, s]) => {
          const [a, b] = k.split("-").map(Number);
          return (
            <div key={k} className="flex justify-between text-sm">
              <span className="font-mono">{L(a) + L(b)}</span>
              <span className="tabular text-muted">
                {fmt(s.avg, 2)} · {s.count}×
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
