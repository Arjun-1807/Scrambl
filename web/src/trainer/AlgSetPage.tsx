import { useEffect, useMemo, useState } from "react";
import { Link, useParams, Navigate, useSearchParams } from "react-router-dom";
import PageTip from "../components/PageTip";
import { SET_MAP, type AlgCase, type AlgSet, algSolvesCase, caseFrequency } from "./sets";
import { bracketTriggers } from "./triggers";
import { useKVValue, useSettings } from "../lib/store";
import CaseImage from "./CaseImage";
import { useCaseProgress, useSelection, useResults, defaultAlg, type Status } from "./progress";
import TrainSession, { type TrainMode } from "./TrainSession";
import Modal from "../components/Modal";
import { fmt } from "../lib/time";
import { IconChevronLeft, IconPlay, IconTrash } from "../components/Icons";
import { countMoves } from "../cube/cube.ts";
import FingertrickPanel, { playerOpts } from "./FingertrickPanel";
import { ergonomics } from "./fingertricks";

const STATUS_COLOR: Record<Status, string> = { unknown: "bg-line", learning: "bg-warn", learned: "bg-good" };

export default function AlgSetPage() {
  const { setId = "" } = useParams();
  const set = SET_MAP[setId];
  const [progress, setProgress] = useCaseProgress(setId);
  const [selection, setSelection] = useSelection(setId);
  const { stats, add, remove, clear, results } = useResults(setId);
  const [group, setGroup] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [openCase, setOpenCase] = useState<AlgCase | null>(null);
  const [session, setSession] = useState<TrainMode | null>(null);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [hiddenList, setHidden] = useKVValue<string[]>(`hidden:${setId}`, []);
  const [showHidden, setShowHidden] = useState(false);
  const [settings, setSettings] = useSettings();
  const fa = (a: string) => (settings.showTriggers ? bracketTriggers(a) : a);
  const [params, setParams] = useSearchParams();
  const presetName = params.get("preset");
  const preset = set?.presets?.find((p) => p.name === presetName);
  const [moreOpen, setMoreOpen] = useState(false);
  // the Learn lesson that teaches this set (2-look presets have their own)
  const lesson = preset ? "/learn/last-layer" : ({ oll: "/learn/oll-pll", pll: "/learn/oll-pll", f2l: "/learn/f2l" } as Record<string, string>)[setId];
  // opening a preset with nothing selected selects it, so Train works straight away
  useEffect(() => {
    if (preset && selection.length === 0) setSelection(preset.ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presetName]);

  const groups = useMemo(() => (set ? [...new Set(set.cases.map((c) => c.group.split(" · ")[0]))] : []), [set]);
  if (!set) return <Navigate to="/trainer" />;

  const sel = new Set(selection);
  const hidden = new Set(hiddenList);
  const visible = set.cases.filter(
    (c) => (!preset || preset.ids.includes(c.id)) && (showHidden || !hidden.has(c.id)) && (group === "all" || c.group.split(" · ")[0] === group) && (statusFilter === "all" || (progress[c.id]?.status ?? "unknown") === statusFilter),
  );
  const toggle = (id: string) => setSelection(sel.has(id) ? selection.filter((x) => x !== id) : [...selection, id]);
  const setStatus = (id: string, status: Status) => setProgress((p) => ({ ...p, [id]: { ...p[id], status } }));
  const counts = { learned: 0, learning: 0, unknown: 0 };
  set.cases.filter((c) => !preset || preset.ids.includes(c.id)).forEach((c) => counts[progress[c.id]?.status ?? "unknown"]++);
  const selectedIds = set.cases.filter((c) => sel.has(c.id) && !hidden.has(c.id)).map((c) => c.id);
  const toggleHidden = (id: string) => setHidden(hidden.has(id) ? hiddenList.filter((x) => x !== id) : [...hiddenList, id]);

  // group cases for display
  const byGroup = new Map<string, AlgCase[]>();
  visible.forEach((c) => {
    const g = c.group;
    if (!byGroup.has(g)) byGroup.set(g, []);
    byGroup.get(g)!.push(c);
  });

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/trainer" className="btn btn-ghost btn-sm">
          <IconChevronLeft size={16} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{preset ? preset.name : set.name}</h1>
          <div className="text-sm text-muted">
            {preset ? `${preset.ids.length} beginner-friendly cases from ${set.name}` : set.description}
            {lesson && (
              <>
                {" "}
                <Link to={lesson} className="text-accent whitespace-nowrap">
                  New to these? Read the lesson
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
      {set.note && <div className="text-sm bg-warn/10 border border-warn/30 rounded-xl px-4 py-2.5 text-warn">{set.note}</div>}
      {preset && (
        <div className="text-sm flex items-center gap-3 rounded-xl border border-line px-4 py-2.5">
          <span className="text-muted">
            Showing only the {preset.ids.length} cases of <b className="text-text">{preset.name}</b>.
          </span>
          <button className="chip ml-auto" onClick={() => setParams({})}>
            Show all {set.cases.length} {set.name} cases
          </button>
        </div>
      )}
      <PageTip id="algset" title="Learning algorithms here">
        <b>1.</b> Tap a case to select it (open <b>details</b> to see the algorithm play in 3D). <b>2.</b> Press <b>Train</b>: you get a scramble that leads to one of your selected cases. Solve it with the algorithm. <b>3.</b> Mark it <b>learning</b> → <b>learned</b> as it sticks. Stuck mid-solve? Press <b>Hint</b> (or →). Learn 2–3 new cases at a time, not more.
      </PageTip>

      <div className="card p-3 sm:p-4 flex flex-wrap items-center gap-3 sticky top-0 md:top-2 z-10">
        <div className="flex max-sm:basis-full sm:flex-1 gap-x-4 gap-y-1 text-sm whitespace-nowrap">
          <span><span className="inline-block w-2 h-2 rounded-full bg-good mr-1.5" />{counts.learned} learned</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-warn mr-1.5" />{counts.learning} learning</span>
          <span><span className="inline-block w-2 h-2 rounded-full bg-line mr-1.5" />{counts.unknown} new</span>
          <span className="text-muted ml-auto">{selectedIds.length} selected</span>
        </div>
        <div className="flex gap-2">
          <button className="btn btn-primary" disabled={!selectedIds.length} onClick={() => setSession("train")} title="Solve the case from a real scramble">
            <IconPlay size={14} /> Train
          </button>
          <button className="btn" disabled={!selectedIds.length} onClick={() => setSession("recap")} title="Every selected case exactly once">
            Recap
          </button>
          <button className="btn" disabled={!selectedIds.length} onClick={() => setSession("drill")} title="Recognition only: see the case, name it">
            Recognition
          </button>
        </div>
      </div>

      {selectedIds.length === 0 && <div className="text-sm text-accent">Tap the cases you want to practise{set.presets?.length ? ", or pick a ready-made group," : ""} then press Train.</div>}
      <div className="flex flex-wrap gap-2 items-center">
        {set.presets?.map((p) => (
          <button key={p.name} className="chip" onClick={() => setSelection(p.ids)}>
            Select {p.name}
          </button>
        ))}
        <button className="chip" onClick={() => setSelection([...new Set([...selection, ...visible.map((c) => c.id)])])}>
          Select all shown
        </button>
        <button className="chip" onClick={() => setSelection([])}>
          Clear selection
        </button>
        <span className="flex-1" />
        <button className={`chip ${moreOpen ? "chip-on" : ""}`} onClick={() => setMoreOpen(!moreOpen)}>
          {moreOpen ? "Fewer options ▴" : "More options ▾"}
        </button>
      </div>
      {moreOpen && (
      <>
      <div className="flex flex-wrap gap-2 items-center">
        <span className="label mr-1">Select</span>
        <button className="chip" onClick={() => setSelection(selection.filter((id) => !visible.some((c) => c.id === id)))}>
          − all shown
        </button>
        {(["learning", "learned", "unknown"] as Status[]).map((s) => (
          <button key={s} className="chip" onClick={() => setSelection(set.cases.filter((c) => (progress[c.id]?.status ?? "unknown") === s).map((c) => c.id))}>
            only {s === "unknown" ? "new" : s}
          </button>
        ))}
        <span className="flex-1" />
        <button className="chip" onClick={() => setBulkOpen(true)}>
          Bulk import algs
        </button>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <span className="label mr-1">Show</span>
        <button className={`chip ${group === "all" ? "chip-on" : ""}`} onClick={() => setGroup("all")}>
          All groups
        </button>
        {groups.map((g) => (
          <button key={g} className={`chip ${group === g ? "chip-on" : ""}`} onClick={() => setGroup(g)}>
            {g}
          </button>
        ))}
        <span className="mx-2 text-line">|</span>
        {(["all", "unknown", "learning", "learned"] as const).map((s) => (
          <button key={s} className={`chip ${statusFilter === s ? "chip-on" : ""}`} onClick={() => setStatusFilter(s)}>
            {s === "all" ? "Any status" : s === "unknown" ? "New" : s[0].toUpperCase() + s.slice(1)}
          </button>
        ))}
        <span className="mx-2 text-line">|</span>
        <button className={`chip ${showHidden ? "chip-on" : ""}`} onClick={() => setShowHidden(!showHidden)} title="Cases you hid because you don't plan to learn them">
          {showHidden ? "Showing" : "Show"} hidden ({hiddenList.length})
        </button>
        <button className={`chip ${settings.showTriggers ? "chip-on" : ""}`} onClick={() => setSettings({ showTriggers: !settings.showTriggers })} title="Group algs into triggers like (R U R' U')">
          (triggers)
        </button>
      </div>
      </>
      )}

      {[...byGroup.entries()].map(([g, cases]) => (
        <section key={g}>
          <div className="flex items-center gap-2 mb-2">
            <div className="text-sm font-semibold">{g}</div>
            <button className="text-xs text-muted hover:text-accent" onClick={() => setSelection([...new Set([...selection, ...cases.map((c) => c.id)])])}>
              select group
            </button>
          </div>
          <div className="grid grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-2">
            {cases.map((c) => {
              const st = progress[c.id]?.status ?? "unknown";
              const s = stats[c.id];
              const on = sel.has(c.id);
              return (
                <div
                  key={c.id}
                  className={`card p-2.5 flex flex-col items-center gap-1.5 cursor-pointer transition-colors relative ${hidden.has(c.id) ? "opacity-40" : ""} ${on ? "!border-accent bg-accent/5" : "hover:border-muted"}`}
                  onClick={() => toggle(c.id)}
                >
                  <span className={`absolute top-2 left-2 w-2 h-2 rounded-full ${STATUS_COLOR[st]}`} />
                  <input type="checkbox" readOnly checked={on} className="absolute top-2 right-2 accent-[var(--color-accent)]" />
                  <CaseImage set={set} c={c} size={set.view === "f2l" ? 92 : 84} />
                  <div className="text-sm font-medium">{c.name}</div>
                  <div className="font-mono text-[10.5px] text-muted text-center leading-snug line-clamp-2 min-h-[2.5em]">{fa(defaultAlg(c, progress[c.id]))}</div>
                  <div className="flex items-center justify-between w-full text-[11px] text-muted">
                    <span className="tabular">{s ? `${fmt(s.avg, 2)} · ${s.count}×` : "—"}</span>
                    <span className="flex">
                      <button
                        className="hover:text-bad px-1"
                        title={hidden.has(c.id) ? "Unhide this case" : "Hide this case (not planning to learn it)"}
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleHidden(c.id);
                        }}
                      >
                        {hidden.has(c.id) ? "unhide" : "hide"}
                      </button>
                      <button
                        className="hover:text-accent px-1"
                        onClick={(e) => {
                          e.stopPropagation();
                          setOpenCase(c);
                        }}
                      >
                        details
                      </button>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}

      <div className="text-xs text-muted flex items-center gap-3">
        {results.length} trainer times saved for {set.name}.
        <ClearButton onClear={clear} />
      </div>

      {openCase && (
        <CaseModal
          c={openCase}
          onClose={() => setOpenCase(null)}
          progress={progress[openCase.id] ?? {}}
          update={(patch) => setProgress((p) => ({ ...p, [openCase.id]: { ...p[openCase.id], ...patch } }))}
          stats={stats[openCase.id]}
          setId={setId}
        />
      )}
      {bulkOpen && <BulkImport setId={setId} onClose={() => setBulkOpen(false)} />}

      {session && (
        <TrainSession
          set={set}
          caseIds={selectedIds}
          mode={session}
          progress={progress}
          setStatus={setStatus}
          stats={stats}
          addResult={add}
          removeResult={remove}
          onExit={() => setSession(null)}
        />
      )}
    </div>
  );
}

function ClearButton({ onClear }: { onClear: () => void }) {
  const [confirm, setConfirm] = useState(false);
  return confirm ? (
    <span className="flex gap-1">
      <button className="btn btn-sm btn-danger" onClick={() => { onClear(); setConfirm(false); }}>
        Delete all trainer times for this set
      </button>
      <button className="btn btn-sm" onClick={() => setConfirm(false)}>
        Cancel
      </button>
    </span>
  ) : (
    <button className="hover:text-bad" onClick={() => setConfirm(true)}>
      reset stats
    </button>
  );
}

function CaseModal({
  c,
  onClose,
  progress,
  update,
  stats,
  setId,
}: {
  c: AlgCase;
  onClose: () => void;
  progress: { status?: Status; alg?: string; custom?: string[]; note?: string };
  update: (p: Partial<{ status: Status; alg: string; custom: string[]; note: string }>) => void;
  stats?: { count: number; best: number; avg: number };
  setId: string;
}) {
  const set = SET_MAP[setId];
  const [settings] = useSettings();
  const [newAlg, setNewAlg] = useState("");
  const [err, setErr] = useState("");
  const all = [...c.algs, ...(progress.custom ?? [])];
  const chosen = progress.alg || c.algs[0];
  const [ftAlg, setFtAlg] = useState<string | null>(null);
  const shownFt = ftAlg && all.includes(ftAlg) ? ftAlg : chosen;
  function addCustom() {
    const a = newAlg.trim();
    if (!a) return;
    let ok = false;
    try {
      ok = algSolvesCase(set, c, a);
    } catch {
      return setErr("Couldn't parse that alg.");
    }
    if (!ok) return setErr("That alg doesn't solve this case (checked up to AUF).");
    update({ custom: [...(progress.custom ?? []), a], alg: a });
    setNewAlg("");
  }

  return (
    <Modal open onClose={onClose} title={c.name} wide>
      <div className="flex flex-col md:flex-row gap-6">
        <div className="flex flex-col items-center gap-3">
          <CaseImage set={set} c={c} size={180} />
          <div className="text-xs text-muted">{c.group}</div>
          <div className="flex gap-1">
            {(["unknown", "learning", "learned"] as Status[]).map((s) => (
              <button key={s} className={`chip ${(progress.status ?? "unknown") === s ? "chip-on" : ""}`} onClick={() => update({ status: s })}>
                {s === "unknown" ? "new" : s}
              </button>
            ))}
          </div>
          <div className="text-xs text-muted tabular" title="How often this case comes up in real solves">
            {freqPct(set, c)}% of {set.name} cases in real solves
          </div>
          {stats && (
            <div className="text-sm text-muted tabular">
              {stats.count} solves · avg12 {fmt(stats.avg, 2)} · best {fmt(stats.best, 2)}
            </div>
          )}
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <div className="label">Algorithms (click to make default)</div>
          {all.map((a, i) => (
            <div key={i} className={`flex items-center gap-2 p-2 rounded-lg border cursor-pointer ${a === chosen ? "border-accent bg-accent/10" : "border-line hover:border-muted"}`} onClick={() => update({ alg: a })}>
              <span className="font-mono text-sm flex-1">{settings.showTriggers ? bracketTriggers(a) : a}</span>
              <span className="text-xs text-muted">{countMoves(a)}m</span>
              <ErgoBadge alg={a} />
              <button
                className={`text-xs px-1.5 rounded ${a === shownFt ? "text-accent" : "text-muted hover:text-text"}`}
                title="Show fingertricks for this alg"
                onClick={(e) => {
                  e.stopPropagation();
                  setFtAlg(a);
                }}
              >
                ✋
              </button>
              {i >= c.algs.length && (
                <button
                  className="text-muted hover:text-bad"
                  onClick={(e) => {
                    e.stopPropagation();
                    update({ custom: (progress.custom ?? []).filter((x) => x !== a), alg: chosen === a ? "" : chosen });
                  }}
                >
                  <IconTrash size={14} />
                </button>
              )}
            </div>
          ))}
          <div className="flex gap-2 mt-2">
            <input className="input font-mono text-sm" placeholder="Add your own alg, e.g. R U R' U'…" value={newAlg} onChange={(e) => { setNewAlg(e.target.value); setErr(""); }} onKeyDown={(e) => e.key === "Enter" && addCustom()} />
            <button className="btn" onClick={addCustom}>
              Add
            </button>
          </div>
          {err && <div className="text-sm text-bad">{err}</div>}
          <div className="text-xs text-muted">Custom algs are checked against the case before they are saved. Rotations, wide moves, slices and (R U R' U')2 / [R, U] notation are supported.</div>
        </div>
      </div>
      <div className="border-t border-line mt-5 pt-4 flex flex-col gap-3">
        <div className="flex items-baseline gap-2">
          <div className="label">Fingertricks</div>
          <span className="font-mono text-sm">{shownFt}</span>
        </div>
        <FingertrickPanel alg={shownFt} {...playerOpts(setId)} />
        <textarea
          className="input text-sm min-h-16"
          placeholder="My notes for this case: the fingertricks / grip that work for me, recognition tips…"
          defaultValue={progress.note ?? ""}
          onBlur={(e) => e.target.value !== (progress.note ?? "") && update({ note: e.target.value })}
        />
      </div>
    </Modal>
  );
}

function BulkImport({ setId, onClose }: { setId: string; onClose: () => void }) {
  const set = SET_MAP[setId];
  const [, setProgress] = useCaseProgress(setId);
  const [text, setText] = useState("");
  const [report, setReport] = useState<string>("");
  function run() {
    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    let ok = 0;
    const failed: string[] = [];
    const updates: Record<string, string> = {};
    for (const line of lines) {
      // "caseId: alg"  or just "alg" (matched automatically)
      const m = /^([^:]+):\s*(.+)$/.exec(line);
      let target: AlgCase | undefined;
      let alg = line;
      if (m) {
        target = set.cases.find((c) => c.id.toLowerCase() === m[1].trim().toLowerCase() || c.name.toLowerCase() === m[1].trim().toLowerCase());
        alg = m[2];
      }
      if (!target) target = set.cases.find((c) => algSolvesCase(set, c, alg));
      if (target && algSolvesCase(set, target, alg)) {
        updates[target.id] = alg;
        ok++;
      } else failed.push(line);
    }
    setProgress((p) => {
      const n = { ...p };
      for (const [id, alg] of Object.entries(updates)) n[id] = { ...n[id], custom: [...new Set([...(n[id]?.custom ?? []), alg])], alg };
      return n;
    });
    setReport(`${ok} algs imported.${failed.length ? ` Not matched: ${failed.length}` : ""}`);
  }
  return (
    <Modal open onClose={onClose} title={`Bulk import ${set.name} algs`} wide>
      <div className="flex flex-col gap-3">
        <div className="text-sm text-muted">
          One alg per line. Each alg is matched to the case it solves automatically, or use <span className="font-mono">id: alg</span>. Imported algs become the default for their case.
        </div>
        <textarea className="input font-mono text-sm min-h-48" value={text} onChange={(e) => setText(e.target.value)} placeholder={"R U R' U R U2 R'\nPi1-1: R U2 R2 U' R2 U' R2 U2 R"} />
        <div className="flex items-center gap-3">
          <button className="btn btn-primary" onClick={run}>
            Import
          </button>
          <span className="text-sm text-muted">{report}</span>
        </div>
      </div>
    </Modal>
  );
}

function ErgoBadge({ alg }: { alg: string }) {
  const e = useMemo(() => ergonomics(alg), [alg]);
  if (!e) return null;
  const cls = e.score >= 85 ? "text-good" : e.score >= 65 ? "text-warn" : "text-bad";
  return (
    <span className={`text-[11px] tabular ${cls}`} title={`Fingertrick smoothness (higher is better) · ${e.regrips} regrip(s)`}>
      {e.score}
    </span>
  );
}

function freqPct(set: AlgSet, c: AlgCase) {
  const total = set.cases.reduce((a, x) => a + caseFrequency(set, x), 0);
  const p = (100 * caseFrequency(set, c)) / total;
  return p < 1 ? p.toFixed(2) : p.toFixed(1);
}
