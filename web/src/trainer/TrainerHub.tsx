import { Link } from "react-router-dom";
import { ALG_SETS } from "./sets";
import CaseImage from "./CaseImage";
import { useKV } from "../lib/store";
import type { CaseProgress } from "./progress";

function Card({ to, title, subtitle, children, badge }: { to: string; title: string; subtitle: string; children?: React.ReactNode; badge?: string }) {
  return (
    <Link to={to} className="card p-4 hover:border-accent/60 transition-colors flex gap-4 items-center group">
      <div className="shrink-0">{children}</div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <div className="font-semibold text-lg group-hover:text-accent transition-colors">{title}</div>
          {badge && <span className="chip !text-[10px] !py-0">{badge}</span>}
        </div>
        <div className="text-sm text-muted">{subtitle}</div>
      </div>
    </Link>
  );
}

export default function TrainerHub() {
  const kv = useKV((s) => s.data);
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-6">
      <div>
        <h1 className="text-2xl font-bold">Trainer</h1>
        <p className="text-muted text-sm mt-1">Pick a set, choose the cases you want, then train with real scrambles, drill recognition, or recap every case once.</p>
      </div>

      <section>
        <div className="label mb-3">Algorithm sets</div>
        <div className="grid sm:grid-cols-2 gap-3">
          {ALG_SETS.map((set) => {
            const prog = (kv[`algs:${set.id}`] ?? {}) as Record<string, CaseProgress>;
            const learned = set.cases.filter((c) => prog[c.id]?.status === "learned").length;
            const learning = set.cases.filter((c) => prog[c.id]?.status === "learning").length;
            const sample = set.cases[set.id === "pll" ? 11 : set.id === "oll" ? 26 : 0];
            return (
              <Card key={set.id} to={`/trainer/${set.id}`} title={set.name} subtitle={`${set.cases.length} cases · ${set.short}`} badge={learned || learning ? `${learned} learned · ${learning} learning` : undefined}>
                <CaseImage set={set} c={sample} size={64} />
              </Card>
            );
          })}
        </div>
      </section>

      <section>
        <div className="label mb-3">Solver-powered trainers</div>
        <div className="grid sm:grid-cols-2 gap-3">
          <Card to="/trainer/cross" title="Cross trainer" subtitle="Scrambles whose optimal cross is exactly N moves. Plan it, then see every optimal solution.">
            <div className="w-16 h-16 grid place-items-center text-3xl">✚</div>
          </Card>
          <Card to="/trainer/f2l-solver" title="Advanced F2L" subtitle="Any F2L situation: pick the slot, pieces anywhere, free slots, and get optimal solutions.">
            <div className="w-16 h-16 grid place-items-center text-3xl">◩</div>
          </Card>
          <Card to="/bld" title="Blindfolded" subtitle="Letter schemes, memo tracing (OP, M2, 3-style), commutators and letter-pair images.">
            <div className="w-16 h-16 grid place-items-center text-3xl">◉</div>
          </Card>
          <Card to="/trainer/fingertricks" title="Fingertricks" subtitle="Grip and finger technique for every move, trigger drills, alg analyser with 3D playback and a metronome.">
            <div className="w-16 h-16 grid place-items-center text-3xl">✋</div>
          </Card>
        </div>
      </section>
    </div>
  );
}
