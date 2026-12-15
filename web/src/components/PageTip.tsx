import type { ReactNode } from "react";
import { useKVValue } from "../lib/store";

/** A short "how this page works" box that disappears once dismissed (per account). */
export default function PageTip({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  const [hidden, setHidden] = useKVValue<string[]>("tipsHidden", []);
  if (hidden.includes(id)) return null;
  return (
    <div className="card px-4 py-3 flex gap-3 items-start fade-in">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="text-accent mt-0.5 shrink-0" aria-hidden>
        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.2 1 2V17h6v-.3c0-.8.4-1.5 1-2A7 7 0 0 0 12 2z" />
      </svg>
      <div className="flex-1 text-[13px] leading-relaxed">
        <span className="font-semibold">{title}. </span>
        <span className="text-muted [&_b]:text-text [&_b]:font-medium">{children}</span>
      </div>
      <button className="btn btn-sm btn-ghost shrink-0 -my-1" onClick={() => setHidden([...hidden, id])}>
        Dismiss
      </button>
    </div>
  );
}
