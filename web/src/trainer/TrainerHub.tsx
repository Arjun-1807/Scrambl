import { useState } from "react";
import { Link } from "react-router-dom";
import { SET_MAP } from "./sets";
import CaseImage from "./CaseImage";
import { useKV } from "../lib/store";
import type { CaseProgress } from "./progress";
import PageTip from "../components/PageTip";

function Card({ to, title, subtitle, children, badge }: { to: string; title: string; subtitle: string; children?: React.ReactNode; badge?: string }) {
  return (
    <Link to={to} className="card p-4 hover:border-accent/60 transition-colors flex gap-4 items-center group">
      <div className="shrink-0">{children}</div>
      <div className="min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <div className="font-semibold text-lg group-hover:text-accent transition-colors">{title}</div>
          {badge && <span className="chip !text-[10px] !py-0">{badge}</span>}
        </div>
        <div className="text-sm text-muted">{subtitle}</div>
      </div>
    </Link>
  );
}

const Emoji = ({ e }: { e: string }) => <div className="w-16 h-16 grid place-items-center text-3xl">{e}</div>;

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
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Trainer</h1>
        <p className="text-muted text-sm mt-1">Learn algorithms and practise specific parts of the solve. Start at the top and work your way down.</p>
      </div>
      <PageTip id="trainer-hub" title="How training works">
        Open a set, <b>tap the cases</b> you want to learn (or pick a ready-made group), then press <b>Train</b>. You get a real scramble that leads to one of your cases: solve it with the algorithm and the timer tracks how fast you are. Mark cases as <b>learning</b> or <b>learned</b> to keep track.
      </PageTip>

      <section>
        <div className="label mb-1">1 · Start here</div>
        <div className="text-sm text-muted mb-3">
          Once you can solve the cube: two small sets of algorithms that replace the slow last steps of the beginner method.{" "}
          <Link to="/learn/last-layer" className="text-accent whitespace-nowrap">
            New to them? Read the lesson first →
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {setCard("pll", "2-look PLL", "Move the last-layer pieces into place in two short steps.", "2-look PLL", 11)}
          {setCard("oll", "2-look OLL", "Make the whole top one colour in two short steps.", "2-look OLL", 26)}
          <Card to="/trainer/fingertricks" title="Fingertricks" subtitle="Turn with your fingers, not your whole hand: the easiest way to get faster.">
            <Emoji e="✋" />
          </Card>
        </div>
      </section>

      <section>
        <div className="label mb-1">2 · Next</div>
        <div className="text-sm text-muted mb-3">
          Full CFOP: solve the last layer in one look each and the first two layers in pairs. Lessons:{" "}
          <Link to="/learn/f2l" className="text-accent whitespace-nowrap">
            Cross &amp; F2L
          </Link>
          {" · "}
          <Link to="/learn/oll-pll" className="text-accent whitespace-nowrap">
            Full OLL &amp; PLL
          </Link>
        </div>
        <div className="grid sm:grid-cols-2 gap-3">
          {setCard("pll", "PLL (full)", "All 21 ways to finish the cube once the top is one colour.", undefined, 11)}
          {setCard("oll", "OLL (full)", "All 57 ways to make the top one colour in one go.", undefined, 26)}
          {setCard("f2l", "F2L cases", "Pair a corner with its edge and insert them together, for every situation.")}
          <Card to="/trainer/cross" title="Cross trainer" subtitle="Plan the whole cross during inspection. Pick how hard (how many moves) it should be.">
            <Emoji e="✚" />
          </Card>
        </div>
      </section>

      <section>
        <button className="label mb-1 flex items-center gap-2 hover:text-text" onClick={() => setShowAdvanced(!showAdvanced)}>
          3 · Advanced <span className="normal-case font-normal">{showAdvanced ? "▾" : "▸ show"}</span>
        </button>
        {showAdvanced ? (
          <>
            <div className="text-sm text-muted mb-3">For when CFOP feels comfortable.</div>
            <div className="grid sm:grid-cols-2 gap-3">
              {setCard("zbll", "ZBLL", "Solve the whole last layer in one algorithm (472 cases) when the edges are already oriented.")}
              <Card to="/trainer/f2l-solver" title="Advanced F2L" subtitle="Any F2L situation: pieces stuck in slots, free slots, restricted moves. Shows the best solutions.">
                <Emoji e="◩" />
              </Card>
              <Card to="/bld" title="Blindfolded" subtitle="Memorise the cube, put on a blindfold, solve it. Letter schemes, memo and algorithms.">
                <Emoji e="🙈" />
              </Card>
            </div>
          </>
        ) : (
          <div className="text-sm text-muted">ZBLL, advanced F2L and blindfolded solving.</div>
        )}
      </section>
    </div>
  );
}
