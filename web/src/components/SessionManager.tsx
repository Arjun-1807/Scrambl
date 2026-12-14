import { useState } from "react";
import Modal from "./Modal";
import { useData } from "../lib/store";
import { useUI } from "../lib/ui";
import { api, type Session, type Solve } from "../lib/api";
import { EventSelect } from "../pages/TimerPage";
import { eventName } from "../lib/events";
import { fmtSolve } from "../lib/time";
import { IconDownload, IconPlus, IconTrash, IconUpload } from "./Icons";

const CSTIMER_TYPES: Record<string, string> = {
  "333": "333", "222so": "222", "444wca": "444", "555wca": "555", "666wca": "666", "777wca": "777",
  "333ni": "333bf", "333fm": "333fm", "333oh": "333oh", clkwca: "clock", mgmp: "minx", pyrso: "pyram",
  skbso: "skewb", sqrs: "sq1", "444bld": "444bf", "555bld": "555bf",
};

interface CsSession {
  key: string;
  name: string;
  puzzle: string;
  solves: Partial<Solve>[];
}

function parseCsTimer(json: any): CsSession[] {
  let meta: any = json?.properties?.sessionData ?? {};
  if (typeof meta === "string") {
    try {
      meta = JSON.parse(meta);
    } catch {
      meta = {};
    }
  }
  const out: CsSession[] = [];
  for (const key of Object.keys(json)) {
    const m = /^session(\d+)$/.exec(key);
    if (!m || !Array.isArray(json[key])) continue;
    const info = meta[m[1]] ?? {};
    const solves = json[key]
      .filter((r: any) => Array.isArray(r) && Array.isArray(r[0]))
      .map((r: any) => ({
        penalty: r[0][0] === -1 ? -1 : r[0][0] > 0 ? 2000 : 0,
        time_ms: Math.max(0, Number(r[0][1]) || 0),
        scramble: String(r[1] ?? ""),
        comment: String(r[2] ?? ""),
        created_at: r[3] ? Number(r[3]) * 1000 : Date.now(),
      }));
    if (solves.length)
      out.push({ key, name: String(info.name ?? `csTimer ${m[1]}`), puzzle: CSTIMER_TYPES[info.opt?.scrType ?? "333"] ?? "333", solves });
  }
  return out;
}

export default function SessionManager({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { sessions, currentId, createSession, updateSession, deleteSession, importSolves, selectSession, solves } = useData();
  const toast = useUI((s) => s.showToast);
  const [newName, setNewName] = useState("");
  const [newPuzzle, setNewPuzzle] = useState("333");
  const [confirmDel, setConfirmDel] = useState<number | null>(null);
  const [imported, setImported] = useState<CsSession[] | null>(null);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);

  async function onFile(f: File) {
    try {
      const json = JSON.parse(await f.text());
      if (Array.isArray(json?.sessions)) {
        // Scrambl export
        const list: CsSession[] = json.sessions.map((s: any, i: number) => ({ key: String(i), name: s.name, puzzle: s.puzzle ?? "333", solves: s.solves ?? [] }));
        setImported(list);
        setPick(Object.fromEntries(list.map((s) => [s.key, true])));
        return;
      }
      const list = parseCsTimer(json);
      if (!list.length) return toast("No sessions found in that file");
      setImported(list);
      setPick(Object.fromEntries(list.map((s) => [s.key, true])));
    } catch {
      toast("That file is not valid JSON");
    }
  }

  async function runImport() {
    if (!imported) return;
    setBusy(true);
    let total = 0;
    for (const s of imported.filter((s) => pick[s.key])) {
      const created = await createSession(s.name, s.puzzle);
      total += await importSolves(created.id, s.solves);
    }
    setBusy(false);
    setImported(null);
    toast(`Imported ${total} solves`);
  }

  async function exportAll(format: "scrambl" | "cstimer") {
    const all: { s: Session; solves: Solve[] }[] = [];
    for (const s of sessions) all.push({ s, solves: await api.get<Solve[]>(`/sessions/${s.id}/solves`) });
    let data: any;
    if (format === "scrambl") {
      data = {
        app: "scrambl",
        exported_at: Date.now(),
        sessions: all.map(({ s, solves }) => ({
          name: s.name,
          puzzle: s.puzzle,
          solves: solves.map(({ time_ms, penalty, scramble, comment, created_at, puzzle }) => ({ time_ms, penalty, scramble, comment, created_at, puzzle })),
        })),
      };
    } else {
      data = {};
      const meta: any = {};
      all.forEach(({ s, solves }, i) => {
        data[`session${i + 1}`] = solves.map((x) => [[x.penalty, x.time_ms], x.scramble, x.comment, Math.floor(x.created_at / 1000)]);
        meta[i + 1] = { name: s.name, opt: {} };
      });
      data.properties = { sessionData: JSON.stringify(meta) };
    }
    const blob = new Blob([JSON.stringify(data)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `scrambl-${format}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  }

  function exportCsv() {
    const rows = ["No.,Time,Penalty,Scramble,Date,Comment"];
    solves.forEach((s, i) =>
      rows.push([i + 1, fmtSolve(s, 3), s.penalty === -1 ? "DNF" : s.penalty ? "+2" : "", `"${s.scramble.replace(/"/g, '""')}"`, new Date(s.created_at).toISOString(), `"${s.comment.replace(/"/g, '""')}"`].join(",")),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([rows.join("\n")], { type: "text/csv" }));
    a.download = "session.csv";
    a.click();
  }

  return (
    <Modal open={open} onClose={onClose} title="Sessions" wide>
      <div className="flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          {sessions.map((s) => (
            <div key={s.id} className={`flex flex-wrap items-center gap-2 p-2 rounded-xl border ${s.id === currentId ? "border-accent/60 bg-accent/5" : "border-line"}`}>
              <input className="input !py-1 !w-48 text-sm" defaultValue={s.name} onBlur={(e) => e.target.value !== s.name && updateSession(s.id, { name: e.target.value || s.name })} />
              <EventSelect value={s.puzzle} onChange={(v) => updateSession(s.id, { puzzle: v })} className="!py-1 text-sm" />
              <span className="text-xs text-muted">{s.solve_count ?? 0} solves</span>
              <div className="ml-auto flex gap-1">
                {s.id !== currentId && (
                  <button className="btn btn-sm" onClick={() => selectSession(s.id)}>
                    Open
                  </button>
                )}
                {confirmDel === s.id ? (
                  <>
                    <button className="btn btn-sm btn-danger" onClick={() => { deleteSession(s.id); setConfirmDel(null); }}>
                      Delete {s.solve_count ?? 0} solves?
                    </button>
                    <button className="btn btn-sm" onClick={() => setConfirmDel(null)}>
                      Keep
                    </button>
                  </>
                ) : (
                  <button className="btn btn-sm btn-ghost" title="Delete session" onClick={() => setConfirmDel(s.id)}>
                    <IconTrash size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input className="input !w-48 !py-1.5 text-sm" placeholder="New session name" value={newName} onChange={(e) => setNewName(e.target.value)} />
          <EventSelect value={newPuzzle} onChange={setNewPuzzle} className="!py-1.5 text-sm" />
          <button
            className="btn btn-primary btn-sm"
            onClick={async () => {
              await createSession(newName || eventName(newPuzzle), newPuzzle);
              setNewName("");
            }}
          >
            <IconPlus size={14} /> Add session
          </button>
        </div>

        <div className="border-t border-line pt-4 flex flex-col gap-3">
          <div className="label">Import / export</div>
          <div className="flex flex-wrap gap-2">
            <label className="btn btn-sm">
              <IconUpload size={14} /> Import (csTimer or Scrambl JSON)
              <input type="file" accept=".json,.txt,application/json" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
            </label>
            <button className="btn btn-sm" onClick={() => exportAll("scrambl")}>
              <IconDownload size={14} /> Export all (Scrambl)
            </button>
            <button className="btn btn-sm" onClick={() => exportAll("cstimer")}>
              <IconDownload size={14} /> Export all (csTimer format)
            </button>
            <button className="btn btn-sm" onClick={exportCsv}>
              <IconDownload size={14} /> Current session CSV
            </button>
          </div>
          {imported && (
            <div className="card p-3 flex flex-col gap-2">
              <div className="text-sm">Choose sessions to import. Each one becomes a new session here.</div>
              {imported.map((s) => (
                <label key={s.key} className="flex items-center gap-2 text-sm">
                  <input type="checkbox" checked={!!pick[s.key]} onChange={(e) => setPick({ ...pick, [s.key]: e.target.checked })} />
                  <span className="font-medium">{s.name}</span>
                  <span className="text-muted">
                    {eventName(s.puzzle)} · {s.solves.length} solves
                  </span>
                </label>
              ))}
              <div className="flex gap-2">
                <button className="btn btn-primary btn-sm" disabled={busy} onClick={runImport}>
                  {busy ? "Importing…" : "Import selected"}
                </button>
                <button className="btn btn-sm" onClick={() => setImported(null)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
