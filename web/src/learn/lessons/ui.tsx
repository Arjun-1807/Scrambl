// Shared building blocks for the Learn lessons (4LLL, cross & F2L, full OLL/PLL).
// Pictures are drawn the way a CFOP solver holds the cube: cross on the bottom, yellow on top.
import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { applyAlg, solved, invertAlg, toCubie, type State } from "../../cube/cube.ts";
import { LLView, IsoCube } from "../../cube/render";
import { useSettings } from "../../lib/store";
import { f2lMask, pllArrows } from "../../trainer/sets";
import FingertrickPanel from "../../trainer/FingertrickPanel";

/** Colour scheme turned over (z2): the cross colour goes to the bottom, its opposite on top. */
export function useYellowTop(): string[] {
  const [settings] = useSettings();
  return [3, 4, 2, 0, 1, 5].map((f) => settings.cubeColors[f]);
}

export const B = ({ children }: { children: ReactNode }) => <b className="text-text">{children}</b>;
export const Mono = ({ children }: { children: ReactNode }) => <span className="font-mono text-accent whitespace-nowrap">{children}</span>;

/** Top-down last-layer picture. `oll` shows only where yellow is; `arrows` draws PLL arrows. */
export function LLPic({ state, mode = "full", size = 96, arrows = false }: { state: State; mode?: "full" | "oll"; size?: number; arrows?: boolean }) {
  const colors = useYellowTop();
  return <LLView state={state} size={size} mode={mode} colors={colors} arrows={arrows ? pllArrows(toCubie(state)) : undefined} />;
}

/** Cube from the front-right corner: top, front and right faces (what you see while solving). */
export function SidesPic({ state, size = 110 }: { state: State; size?: number }) {
  const colors = useYellowTop();
  return <IsoCube state={state} size={size} colors={colors} />;
}

/** F2L case for the front-right slot, other pieces greyed out. */
export function F2LPic({ alg, size = 96 }: { alg: string; size?: number }) {
  const colors = useYellowTop();
  const state = applyAlg(solved(), invertAlg(alg));
  return <IsoCube state={state} size={size} mask={f2lMask(state)} colors={colors} />;
}

export function Section({ id, title, kicker, children }: { id: string; title: string; kicker?: string; children: ReactNode }) {
  return (
    <section id={id} className="card p-5 flex flex-col gap-3 scroll-mt-4">
      {kicker && <div className="label">{kicker}</div>}
      <h2 className="text-lg font-semibold -mt-1">{title}</h2>
      <div className="text-sm text-muted leading-relaxed flex flex-col gap-3">{children}</div>
    </section>
  );
}

/** One algorithm with its picture, how to hold/recognise it, and a 3D "show me". */
export function AlgCard({ name, nick, alg, pic, hold, note }: { name: string; nick?: string; alg: string; pic: ReactNode; hold?: ReactNode; note?: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-xl border border-line p-3 flex flex-col gap-3">
      <div className="flex gap-4 items-start">
        <div className="shrink-0">{pic}</div>
        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="font-semibold text-text">{name}</span>
            {nick && <span className="text-xs text-muted">"{nick}"</span>}
          </div>
          <div className="font-mono text-accent break-words">{alg}</div>
          {hold && <div className="text-sm text-muted">{hold}</div>}
          {note && <div className="text-xs text-muted">💡 {note}</div>}
        </div>
        <button className="btn btn-sm shrink-0" onClick={() => setOpen(!open)}>
          {open ? "Hide" : "▶ Show me"}
        </button>
      </div>
      {open && (
        <div className="fade-in">
          <FingertrickPanel alg={alg} setupPrefix="z2" />
        </div>
      )}
    </div>
  );
}

export function TrainCTA({ to, title, children }: { to: string; title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-accent/40 bg-accent/5 p-4 flex flex-wrap items-center gap-3">
      <div className="flex-1 min-w-56 text-sm">
        <div className="font-semibold text-text mb-0.5">{title}</div>
        <div className="text-muted">{children}</div>
      </div>
      <Link to={to} className="btn btn-primary">
        Start training →
      </Link>
    </div>
  );
}

/** "On this page" chips that scroll to each section. */
export function Contents({ items }: { items: { id: string; label: string }[] }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {items.map((it, i) => (
        <button key={it.id} className="chip" onClick={() => document.getElementById(it.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}>
          {i + 1}. {it.label}
        </button>
      ))}
    </div>
  );
}

export function Mistakes({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {items.map((m, i) => (
        <li key={i} className="flex gap-2">
          <span className="text-warn shrink-0">⚠</span>
          <span>{m}</span>
        </li>
      ))}
    </ul>
  );
}

export const Grid = ({ children }: { children: ReactNode }) => <div className="grid lg:grid-cols-2 gap-3">{children}</div>;
