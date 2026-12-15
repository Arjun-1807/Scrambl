import { useState } from "react";
import { Link } from "react-router-dom";
import { SET_MAP } from "./sets";
import CaseImage from "./CaseImage";
import { useKV } from "../lib/store";
import type { CaseProgress } from "./progress";
import PageTip from "../components/PageTip";

function Card({ to, title, subtitle, children, badge }: { to: string; title: string; subtitle: string; children?: React.ReactNode; badge?: string }) {
  return (
    <Link to={to} className="card p-3.5 pr-5 hover:border-[var(--t-line-strong)] hover:bg-panel2/40 transition-colors flex gap-4 items-center group">
      <div className="shrink-0">{children}</div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-semibold text-[14.5px] tracking-[-0.01em]">{title}</div>
          {badge && <span className="num text-[11.5px] text-muted bg-panel2 border border-line rounded px-1.5 leading-[18px]">{badge}</span>}
        </div>
        <div className="text-[13px] text-muted mt-0.5 leading-snug">{subtitle}</div>
      </div>
    </Link>
  );
}

/** Small drawn marks for the cards that have no case picture (in place of emoji). */
function Glyph({ kind }: { kind: "hand" | "cross" | "slot" | "blind" }) {
  const sticker = (x: number, y: number, on: boolean, key: string) => (
    <rect key={key} x={x} y={y} width="18" height="18" rx="2.5" fill={on ? "var(--color-text)" : "var(--color-line)"} />
  );
  const grid = (on: (i: number) => boolean) => [0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => sticker(4 + c * 20, 4 + r * 20, on(r * 3 + c), `${r}${c}`)));
  return (
    <svg width="64" height="64" viewBox="0 0 68 68" aria-hidden>
      {kind === "cross" && grid((i) => [1, 3, 4, 5, 7].includes(i))}
      {kind === "slot" && grid((i) => [5, 8].includes(i))}
      {kind === "blind" && (
        <>
          {grid(() => false)}
          <rect x="0" y="28" width="68" height="12" rx="2" fill="var(--color-text)" />
        </>
      )}
      {kind === "hand" && (
        <>
          {grid((i) => [2, 5, 8].includes(i))}
          <path d="M58 14 C66 26 66 42 58 54" fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
          <path d="M53 50 L58 55 L63 49" fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

/** Section heading with an optional line of explanation underneath. */
function Step({ title, children }: { title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <div className="mb-3">
      <h2 className="text-base">{title}</h2>
      {children && <div className="text-[13px] text-muted mt-1 max-w-2xl leading-relaxed">{children}</div>}
    </div>
  );
}

export default function TrainerHub() {
  const kv = useKV((s) => s.data);
  const [showAdvanced, setShowAdvanced] = useState(true);

  const setCard = (id: string, title: string, subtitle: string, preset?: string, sampleIdx = 0) => {
    const set = SET_MAP[id];
    const prog = (kv[`algs:${id}`] ?? {}) as Record<string, CaseProgress>;
    const ids = preset ? set.presets?.find((p) => p.name === preset)?.ids ?? [] : set.cases.map((c) => c.id);
    const learned = ids.filter((c) => prog[c]?.status === "learned").length;
    const learning = ids.filter((c) => prog[c]?.status === "learning").length;
    return (
      <Card key={id + (preset ?? "")} to={`/trainer/${id}${preset ? `?preset=${encodeURIComponent(preset)}` : ""}`} title={title} subtitle={subtitle} badge={learned || learning ? `${learned}/${ids.length} learned` : `${ids.length} algs`}>
        <CaseImage set={set} c={set.cases[sampleIdx]} size={64} />
      </Card>
    );
  };

  return (
    <div className="p-4 md:px-10 md:py-9 max-w-5xl mx-auto flex flex-col gap-9">
      <div>
        <h1 className="text-[28px] leading-tight">Trainer</h1>
        <p className="text-muted mt-1.5 max-w-2xl">Learn algorithms and practise specific parts of the solve. Start at the top and work your way down.</p>
      </div>
      <PageTip id="trainer-hub" title="How training works">
        Open a set, <b>tap the cases</b> you want to learn (or pick a ready-made group), then press <b>Train</b>. You get a real scramble that leads to one of your cases: solve it with the algorithm and the timer tracks how fast you are. Mark cases as <b>learning</b> or <b>learned</b> to keep track.
      </PageTip>

      <section>
        <Step title="Start here">
          Once you can solve the cube: two small sets of algorithms that replace the slow last steps of the beginner method.{" "}
          <Link to="/learn/last-layer" className="text-accent whitespace-nowrap">
            New to them? Read the lesson first →
          </Link>
        </Step>
        <div className="grid sm:grid-cols-2 gap-3">
          {setCard("pll", "2-look PLL", "Move the last-layer pieces into place in two short steps.", "2-look PLL", 11)}
          {setCard("oll", "2-look OLL", "Make the whole top one colour in two short steps.", "2-look OLL", 26)}
          <Card to="/trainer/fingertricks" title="Fingertricks" subtitle="Turn with your fingers, not your whole hand: the easiest way to get faster.">
            <Glyph kind="hand" />
          </Card>
        </div>
      </section>

      <section>
        <Step title="Full CFOP">
          Full CFOP: solve the last layer in one look each and the first two layers in pairs. Lessons:{" "}
          <Link to="/learn/f2l" className="text-accent whitespace-nowrap">
            Cross &amp; F2L
          </Link>
          {" · "}
          <Link to="/learn/oll-pll" className="text-accent whitespace-nowrap">
            Full OLL &amp; PLL
          </Link>
        </Step>
        <div className="grid sm:grid-cols-2 gap-3">
          {setCard("pll", "PLL (full)", "All 21 ways to finish the cube once the top is one colour.", undefined, 11)}
          {setCard("oll", "OLL (full)", "All 57 ways to make the top one colour in one go.", undefined, 26)}
          {setCard("f2l", "F2L cases", "Pair a corner with its edge and insert them together, for every situation.")}
          <Card to="/trainer/cross" title="Cross trainer" subtitle="Plan the whole cross during inspection. Pick how hard (how many moves) it should be.">
            <Glyph kind="cross" />
          </Card>
        </div>
      </section>

      <section>
        <Step
          title={
            <button className="flex items-baseline gap-2 hover:text-accent" onClick={() => setShowAdvanced(!showAdvanced)}>
              Advanced <span className="text-xs text-muted font-normal tracking-normal">{showAdvanced ? "Hide" : "Show"}</span>
            </button>
          }
        >
          {showAdvanced ? "For when CFOP feels comfortable." : "ZBLL, advanced F2L and blindfolded solving."}
        </Step>
        {showAdvanced && (
          <>
            <div className="grid sm:grid-cols-2 gap-3">
              {setCard("zbll", "ZBLL", "Solve the whole last layer in one algorithm (472 cases) when the edges are already oriented.")}
              <Card to="/trainer/f2l-solver" title="Advanced F2L" subtitle="Any F2L situation: pieces stuck in slots, free slots, restricted moves. Shows the best solutions.">
                <Glyph kind="slot" />
              </Card>
              <Card to="/bld" title="Blindfolded" subtitle="Memorise the cube, put on a blindfold, solve it. Letter schemes, memo and algorithms.">
                <Glyph kind="blind" />
              </Card>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
