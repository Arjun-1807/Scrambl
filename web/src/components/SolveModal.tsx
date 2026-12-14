import { useEffect, useState } from "react";
import Modal from "./Modal";
import ScramblePreview from "./ScramblePreview";
import type { Solve } from "../lib/api";
import { fmtSolve, fmtDate } from "../lib/time";
import { useData, useSettings } from "../lib/store";
import { useUI } from "../lib/ui";
import { IconCopy, IconTrash } from "./Icons";

export default function SolveModal({ solve, index, onClose }: { solve: Solve | null; index?: number; onClose: () => void }) {
  const { updateSolve, deleteSolve, sessions } = useData();
  const [settings] = useSettings();
  const toast = useUI((s) => s.showToast);
  const [comment, setComment] = useState("");
  useEffect(() => setComment(solve?.comment ?? ""), [solve]);
  if (!solve) return null;
  const setPen = (p: number) => updateSolve(solve.id, { penalty: p });
  return (
    <Modal open={!!solve} onClose={onClose} title={<span>Solve {index != null ? `#${index + 1}` : ""}</span>}>
      <div className="flex flex-col gap-4">
        <div className="text-5xl timer-digits text-center py-2">{fmtSolve(solve, settings.decimals)}</div>
        <div className="flex gap-2 justify-center">
          {[
            [0, "OK"],
            [2000, "+2"],
            [-1, "DNF"],
          ].map(([p, l]) => (
            <button key={l} className={`btn btn-sm ${solve.penalty === p ? "btn-primary" : ""}`} onClick={() => setPen(p as number)}>
              {l}
            </button>
          ))}
        </div>
        <div className="text-xs text-muted text-center">{fmtDate(solve.created_at)}</div>
        <div>
          <div className="label mb-1">Scramble</div>
          <div className="font-mono text-sm bg-bg rounded-lg p-3 border border-line whitespace-pre-wrap break-words">{solve.scramble || "—"}</div>
          <div className="mt-2 flex justify-center">
            <ScramblePreview event={solve.puzzle} scramble={solve.scramble} size={12} />
          </div>
        </div>
        <label>
          <div className="label mb-1">Comment</div>
          <textarea
            className="input min-h-16"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            onBlur={() => comment !== solve.comment && updateSolve(solve.id, { comment })}
          />
        </label>
        <div className="flex items-center gap-2 flex-wrap">
          <button
            className="btn btn-sm"
            onClick={() => {
              navigator.clipboard.writeText(`${fmtSolve(solve, settings.decimals)}   ${solve.scramble}`);
              toast("Copied");
            }}
          >
            <IconCopy size={14} /> Copy
          </button>
          <select
            className="input !w-auto !py-1 text-sm"
            value={solve.session_id}
            onChange={(e) => {
              updateSolve(solve.id, { session_id: Number(e.target.value) });
              onClose();
            }}
          >
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                Move to: {s.name}
              </option>
            ))}
          </select>
          <button
            className="btn btn-sm btn-danger ml-auto"
            onClick={() => {
              deleteSolve(solve.id);
              onClose();
            }}
          >
            <IconTrash size={14} /> Delete
          </button>
        </div>
      </div>
    </Modal>
  );
}
