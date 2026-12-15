import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { shuffle } from "../learn/lessons/Quiz";
import type { Opt, Step } from "./types";
import Visual from "./Visual";
import { IconChevronLeft } from "../components/Icons";

export interface RunResult {
  correct: number; // first-try correct answers
  asked: number; // questions asked (first tries)
  mistakes: number;
}

interface Item {
  step: Step;
  order: number[]; // shuffled option order for choice steps
  retry: boolean;
}

const optKey = (o: Opt) => (typeof o === "string" ? o : o.key);

/**
 * Plays a list of steps one at a time. In "lesson" mode a wrong answer comes back at the end;
 * in "test" mode every question is asked once and only the score matters.
 */
export default function StepRunner({ steps, mode, onFinish, onExit }: { steps: Step[]; mode: "lesson" | "test"; onFinish: (r: RunResult) => void; onExit: () => void }) {
  const initial = useMemo<Item[]>(() => steps.map((s) => ({ step: s, order: s.t === "choice" ? shuffle(s.opts.map((_, i) => i)) : [], retry: false })), [steps]);
  const [queue, setQueue] = useState(initial);
  const [i, setI] = useState(0);
  // the answer picked at each position of the queue, so going back shows it (and can't be re-scored)
  const [picks, setPicks] = useState<Record<number, number>>({});
  const [score, setScore] = useState<RunResult>({ correct: 0, asked: 0, mistakes: 0 });

  const item = queue[i];
  const step = item?.step;
  const picked = picks[i] ?? null;
  const answered = picked != null;
  const right = answered && picked === 0; // option 0 is the correct one

  const next = () => {
    if (i + 1 >= queue.length) return onFinish(score);
    setI(i + 1);
  };
  const back = () => {
    if (i > 0) setI(i - 1);
  };

  const choose = (opt: number) => {
    if (answered || step?.t !== "choice") return;
    setPicks((p) => ({ ...p, [i]: opt }));
    const ok = opt === 0;
    if (!item.retry) setScore((s) => ({ ...s, asked: s.asked + 1, correct: s.correct + (ok ? 1 : 0), mistakes: s.mistakes + (ok ? 0 : 1) }));
    else if (!ok) setScore((s) => ({ ...s, mistakes: s.mistakes + 1 }));
    if (!ok && mode === "lesson") setQueue((q) => [...q, { step, order: shuffle(item.order), retry: true }]);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (step?.t === "choice" && !answered) {
        const n = Number(e.key);
        if (n >= 1 && n <= item.order.length) choose(item.order[n - 1]);
      } else if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        next();
      } else if (e.key === "Escape") onExit();
      if (e.key === "ArrowLeft" || e.key === "Backspace") back();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!step) return null;
  const progress = Math.min(1, i / queue.length);

  return (
    <div className="h-full flex flex-col">
      {/* top: close + progress */}
      <div className="flex items-center gap-4 px-4 md:px-8 py-4 max-w-3xl w-full mx-auto">
        <button className="btn btn-ghost btn-sm !px-2" onClick={onExit} title="Leave (Esc)" aria-label="Leave">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <div className="flex-1 h-2 rounded-full bg-panel2 overflow-hidden">
          <div className="h-full bg-accent rounded-full transition-[width] duration-500 ease-out" style={{ width: `${Math.max(4, progress * 100)}%` }} />
        </div>
        {mode === "test" && <span className="text-xs text-muted num">{i + 1}/{queue.length}</span>}
      </div>

      {/* step */}
      <div className="flex-1 min-h-0 overflow-auto">
        <div key={i} className="max-w-xl mx-auto px-5 py-4 flex flex-col gap-5 fade-in">
          {item.retry && <div className="text-xs font-medium text-warn">Let's try this one again</div>}
          {step.t === "learn" && (
            <>
              <h2 className="text-2xl leading-tight">{step.title}</h2>
              {step.visual && (
                <div className="flex justify-center py-2">
                  <Visual v={step.visual} />
                </div>
              )}
              <div className="text-[15px] leading-relaxed text-muted [&_b]:text-text [&_b]:font-semibold">{step.body}</div>
            </>
          )}
          {step.t === "cube" && (
            <>
              <div className="flex items-center gap-2 text-xs font-medium text-accent">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M4 10h16M4 15h16M10 4v16M15 4v16" /></svg>
                On your cube
              </div>
              <h2 className="text-2xl leading-tight">{step.title}</h2>
              {step.visual && (
                <div className="flex justify-center py-2">
                  <Visual v={step.visual} />
                </div>
              )}
              <div className="text-[15px] leading-relaxed text-muted [&_b]:text-text [&_b]:font-semibold">{step.body}</div>
              {step.link && (
                <Link to={step.link.to} target="_blank" rel="noopener" className="text-sm text-accent self-start">
                  {step.link.label} ↗
                </Link>
              )}
            </>
          )}
          {step.t === "choice" && (
            <>
              <h2 className="text-xl leading-snug">{step.q}</h2>
              {step.visual && (
                <div className="flex justify-center">
                  <Visual v={step.visual} />
                </div>
              )}
              <div className={`grid gap-2 ${step.opts.some((o) => typeof o !== "string") ? "grid-cols-2" : ""}`}>
                {item.order.map((oi, n) => {
                  const o = step.opts[oi];
                  const isPicked = picked === oi;
                  const state = !answered ? "" : oi === 0 ? "border-good bg-good/10 text-text" : isPicked ? "border-bad bg-bad/10 text-text" : "opacity-50";
                  return (
                    <button
                      key={optKey(o)}
                      disabled={answered}
                      onClick={() => choose(oi)}
                      className={`card !rounded-lg text-left px-4 py-3 flex items-center gap-3 transition-colors border ${!answered ? "hover:border-[var(--t-line-strong)] hover:bg-panel2/60" : ""} ${state}`}
                    >
                      <span className="kbd shrink-0 max-md:hidden">{n + 1}</span>
                      {typeof o === "string" ? <span className={`text-[15px] ${step.mono ? "font-mono text-[14px]" : ""}`}>{o}</span> : <Visual v={o.visual} size={120} />}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* bottom: feedback + action */}
      <div className={`border-t transition-colors ${!answered ? "border-line" : right ? "border-good/40 bg-good/[.07]" : "border-bad/40 bg-bad/[.07]"}`}>
        <div className="max-w-xl mx-auto px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] flex items-center gap-4 min-h-20">
          {i > 0 && (
            <button className="btn !h-10 !pl-2 !pr-3 shrink-0 self-center" onClick={back} title="Previous step (←)">
              <IconChevronLeft size={16} /> Back
            </button>
          )}
          {step.t === "choice" ? (
            answered ? (
              <>
                <div className="flex-1 min-w-0 text-sm">
                  <div className={`font-semibold text-[15px] ${right ? "text-good" : "text-bad"}`}>{right ? pickPraise(i) : "Not quite"}</div>
                  {!right && (
                    <div className="text-muted mt-0.5">
                      Answer: <span className={`text-text ${step.mono ? "font-mono" : ""}`}>{typeof step.opts[0] === "string" ? step.opts[0] : step.opts[0].label}</span>
                    </div>
                  )}
                  {step.why && <div className="text-muted mt-0.5 [&_b]:text-text">{step.why}</div>}
                </div>
                <button className="btn btn-primary !h-10 !px-6 shrink-0" onClick={next} autoFocus>
                  Continue
                </button>
              </>
            ) : (
              <div className="text-sm text-muted">Pick an answer{mode === "lesson" ? "" : ""}.</div>
            )
          ) : (
            <>
              <div className="flex-1" />
              <button className="btn btn-primary !h-10 !px-6" onClick={next} autoFocus>
                {step.t === "cube" ? step.done ?? "Done" : "Continue"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const PRAISE = ["Correct", "Nice", "That's it", "Right", "Spot on"];
const pickPraise = (i: number) => PRAISE[i % PRAISE.length];
