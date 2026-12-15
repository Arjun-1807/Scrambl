import { useMemo, useState } from "react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar } from "recharts";
import { useData, useSettings } from "../lib/store";
import { effective, fmt, fmtDate, fmtSolve } from "../lib/time";
import { rolling, sessionStats } from "../lib/stats";
import { eventName } from "../lib/events";
import AverageModal from "../components/AverageModal";
import SolveModal from "../components/SolveModal";
import type { Solve } from "../lib/api";

function Tile({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card p-4">
      <div className="label">{label}</div>
      <div className="text-2xl font-semibold tabular mt-1">{value}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </div>
  );
}

export default function StatsPage() {
  const { sessions, currentId, solves, selectSession } = useData();
  const [settings] = useSettings();
  const d = settings.decimals;
  const [avgModal, setAvgModal] = useState<{ start: number; n: number } | null>(null);
  const [modalSolve, setModalSolve] = useState<Solve | null>(null);
  const [range, setRange] = useState<"all" | "100" | "1000">("all");
  const session = sessions.find((s) => s.id === currentId);

  const stats = useMemo(() => sessionStats(solves, [3, 5, 12, 25, 50, 100, 200, 500, 1000]), [solves]);
  const times = useMemo(() => solves.map(effective), [solves]);

  const chart = useMemo(() => {
    const a5 = rolling(times, 5);
    const a12 = rolling(times, 12);
    const a100 = rolling(times, 100);
    const rows = times.map((t, i) => ({
      i: i + 1,
      time: Number.isFinite(t) ? t / 1000 : null,
      ao5: Number.isFinite(a5[i]) ? a5[i] / 1000 : null,
      ao12: Number.isFinite(a12[i]) ? a12[i] / 1000 : null,
      ao100: Number.isFinite(a100[i]) ? a100[i] / 1000 : null,
    }));
    return range === "all" ? rows : rows.slice(-Number(range));
  }, [times, range]);

  const histogram = useMemo(() => {
    const fin = times.filter(Number.isFinite).map((t) => t / 1000);
    if (fin.length < 2) return [];
    const lo = Math.min(...fin), hi = Math.max(...fin);
    const span = hi - lo || 1;
    const step = [0.25, 0.5, 1, 2, 5, 10, 30, 60].find((s) => span / s <= 30) ?? 60;
    const start = Math.floor(lo / step) * step;
    const bins: { bin: string; count: number }[] = [];
    for (let b = start; b <= hi; b += step) bins.push({ bin: b.toFixed(step < 1 ? 2 : 0), count: 0 });
    fin.forEach((t) => bins[Math.min(bins.length - 1, Math.floor((t - start) / step))].count++);
    return bins;
  }, [times]);

  const pbs = useMemo(() => {
    const out: { i: number; kind: string; value: number; date: number }[] = [];
    let best = Infinity;
    times.forEach((t, i) => {
      if (t < best) {
        best = t;
        out.push({ i, kind: "single", value: t, date: solves[i].created_at });
      }
    });
    const a5 = rolling(times, 5);
    let b5 = Infinity;
    a5.forEach((t, i) => {
      if (!Number.isNaN(t) && t < b5) {
        b5 = t;
        out.push({ i, kind: "ao5", value: t, date: solves[i].created_at });
      }
    });
    return out.sort((a, b) => b.date - a.date || b.i - a.i).slice(0, 15);
  }, [times, solves]);

  const tick = { fill: "var(--color-muted)", fontSize: 11 };

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Statistics</h1>
        <select className="input !w-auto !py-1.5 text-sm ml-auto" value={currentId ?? ""} onChange={(e) => selectSession(Number(e.target.value))}>
          {sessions.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name} ({eventName(s.puzzle)})
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Tile label="Solves" value={`${stats.solved}/${stats.count}`} sub={session ? eventName(session.puzzle) : ""} />
        <Tile label="Best" value={fmt(stats.best, d)} />
        <Tile label="Mean" value={fmt(stats.mean, d)} />
        <Tile label="Worst" value={fmt(stats.worst, d)} />
        <Tile label="Std dev" value={fmt(stats.sd, d)} />
      </div>

      <div className="card p-4">
        <div className="flex items-center mb-3">
          <div className="font-semibold">Progress</div>
          <div className="ml-auto flex gap-1">
            {(["100", "1000", "all"] as const).map((r) => (
              <button key={r} className={`chip ${range === r ? "chip-on" : ""}`} onClick={() => setRange(r)}>
                {r === "all" ? "All" : `Last ${r}`}
              </button>
            ))}
          </div>
        </div>
        {chart.length > 1 ? (
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chart} margin={{ left: -10, right: 10 }}>
              <CartesianGrid stroke="var(--color-line)" vertical={false} />
              <XAxis dataKey="i" tick={tick} stroke="var(--color-line)" />
              <YAxis tick={tick} stroke="var(--color-line)" domain={["auto", "auto"]} tickFormatter={(v: number) => (v < 20 ? v.toFixed(1) : fmt(v * 1000, 0))} />
              <Tooltip contentStyle={{ background: "var(--color-panel)", border: "1px solid var(--color-line)", borderRadius: "var(--t-r-md)", color: "var(--color-text)" }} formatter={(v: number) => fmt(v * 1000, d)} labelFormatter={(l) => `Solve ${l}`} />
              <Line type="monotone" dataKey="time" stroke="var(--color-muted)" strokeOpacity={0.6} dot={false} strokeWidth={1} isAnimationActive={false} connectNulls />
              <Line type="monotone" dataKey="ao5" stroke="var(--color-accent)" dot={false} strokeWidth={2} isAnimationActive={false} />
              <Line type="monotone" dataKey="ao12" stroke="var(--color-good)" dot={false} strokeWidth={2} isAnimationActive={false} />
              <Line type="monotone" dataKey="ao100" stroke="var(--color-warn)" dot={false} strokeWidth={2} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <div className="text-muted text-sm py-10 text-center">Do a few solves to see your progress chart.</div>
        )}
        <div className="flex gap-4 text-xs text-muted mt-2">
          <span><span className="inline-block w-3 h-0.5 bg-muted/60 align-middle mr-1" />single</span>
          <span><span className="inline-block w-3 h-0.5 bg-accent align-middle mr-1" />ao5</span>
          <span><span className="inline-block w-3 h-0.5 bg-good align-middle mr-1" />ao12</span>
          <span><span className="inline-block w-3 h-0.5 bg-warn align-middle mr-1" />ao100</span>
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-4">
          <div className="font-semibold mb-3">Averages</div>
          <table className="w-full text-sm tabular">
            <thead className="text-muted text-xs">
              <tr>
                <th className="text-left font-medium pb-2"></th>
                <th className="text-right font-medium pb-2">current</th>
                <th className="text-right font-medium pb-2">best</th>
              </tr>
            </thead>
            <tbody>
              {stats.averages.map((a) => (
                <tr key={a.n} className="border-t border-line/50">
                  <td className="py-1.5 text-muted">{a.label}</td>
                  <td className="text-right cursor-pointer hover:text-accent" onClick={() => !Number.isNaN(a.current) && setAvgModal({ start: solves.length - a.n, n: a.n })}>
                    {fmt(a.current, d)}
                  </td>
                  <td className="text-right cursor-pointer hover:text-accent" onClick={() => a.bestIndex >= 0 && setAvgModal({ start: a.bestIndex - a.n + 1, n: a.n })}>
                    {fmt(a.best, d)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card p-4">
          <div className="font-semibold mb-3">Distribution</div>
          {histogram.length ? (
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={histogram} margin={{ left: -20 }}>
                <CartesianGrid stroke="var(--color-line)" vertical={false} />
                <XAxis dataKey="bin" tick={tick} stroke="var(--color-line)" />
                <YAxis tick={tick} stroke="var(--color-line)" allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-panel)", border: "1px solid var(--color-line)", borderRadius: "var(--t-r-md)", color: "var(--color-text)" }} cursor={{ fill: "color-mix(in srgb, var(--color-text) 6%, transparent)" }} />
                <Bar dataKey="count" fill="var(--color-accent)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className="text-muted text-sm py-10 text-center">Not enough data</div>
          )}
        </div>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        <div className="card p-4">
          <div className="font-semibold mb-3">Personal best history</div>
          {pbs.length === 0 && <div className="text-muted text-sm">No PBs yet</div>}
          {pbs.map((p, k) => (
            <div key={k} className="flex items-center gap-3 text-sm py-1.5 border-t border-line/50 first:border-0">
              <span className={`chip ${p.kind === "single" ? "" : "chip-on"}`}>{p.kind}</span>
              <span className="tabular font-medium cursor-pointer hover:text-accent" onClick={() => (p.kind === "single" ? setModalSolve(solves[p.i]) : setAvgModal({ start: p.i - 4, n: 5 }))}>
                {fmt(p.value, d)}
              </span>
              <span className="text-muted text-xs ml-auto">
                #{p.i + 1} · {fmtDate(p.date)}
              </span>
            </div>
          ))}
        </div>
        <div className="card p-4">
          <div className="font-semibold mb-3">All sessions</div>
          <table className="w-full text-sm">
            <tbody>
              {sessions.map((s) => (
                <tr key={s.id} className={`border-t border-line/50 first:border-0 cursor-pointer hover:bg-panel2 ${s.id === currentId ? "text-accent" : ""}`} onClick={() => selectSession(s.id)}>
                  <td className="py-1.5">{s.name}</td>
                  <td className="text-muted">{eventName(s.puzzle)}</td>
                  <td className="text-right tabular">{s.solve_count ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {solves.length > 0 && (
            <div className="mt-4 text-xs text-muted">
              Latest: {fmtSolve(solves[solves.length - 1], d)} on {fmtDate(solves[solves.length - 1].created_at)}
            </div>
          )}
        </div>
      </div>

      <AverageModal open={!!avgModal} start={avgModal?.start ?? 0} n={avgModal?.n ?? 5} solves={solves} onClose={() => setAvgModal(null)} />
      <SolveModal solve={modalSolve} onClose={() => setModalSolve(null)} />
    </div>
  );
}
