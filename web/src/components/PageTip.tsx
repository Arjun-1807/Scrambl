import type { ReactNode } from "react";
import { useKVValue } from "../lib/store";

/** A short "how this page works" box that disappears once dismissed (per account). */
export default function PageTip({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const [hidden, setHidden] = useKVValue<string[]>("tipsHidden", []);
  if (hidden.includes(id)) return null;
  return (
    <div className="rounded-xl border border-accent/30 bg-accent/5 px-4 py-3 flex gap-3 items-start fade-in">
      <span className="text-lg leading-none mt-0.5">💡</span>
      <div className="flex-1 text-sm">
        <div className="font-semibold mb-1">{title}</div>
        <div className="text-muted leading-relaxed [&_b]:text-text">{children}</div>
      </div>
      <button className="btn btn-sm shrink-0" onClick={() => setHidden([...hidden, id])}>
        Got it
      </button>
    </div>
  );
}
