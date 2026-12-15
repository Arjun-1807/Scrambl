import { useState, type ReactNode } from "react";

export interface QuizQuestion {
  picture: ReactNode;
  answer: string;
  options: string[];
  /** Shown after answering: why this is the answer. */
  explain?: ReactNode;
}

export const pick = <T,>(a: readonly T[]): T => a[Math.floor(Math.random() * a.length)];
export function shuffle<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}
/** `n` options including the answer, taken from `pool`. */
export function optionsFrom(answer: string, pool: string[], n = 4): string[] {
  return shuffle([answer, ...shuffle(pool.filter((x) => x !== answer)).slice(0, n - 1)]);
}

/** A recognition drill: picture, pick the name, see why, next. Keeps a score and streak. */
export default function Quiz({ title, intro, make, extra }: { title: string; intro?: ReactNode; make: () => QuizQuestion; extra?: ReactNode }) {
  const [q, setQ] = useState<QuizQuestion>(make);
  const [picked, setPicked] = useState<string | null>(null);
  const [score, setScore] = useState({ right: 0, total: 0, streak: 0 });
  const answer = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === q.answer;
    setScore((s) => ({ right: s.right + (ok ? 1 : 0), total: s.total + 1, streak: ok ? s.streak + 1 : 0 }));
  };
  const next = () => {
    setPicked(null);
    setQ(make());
  };
  return (
    <div className="rounded-xl border border-line bg-panel2/40 p-4 flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="font-semibold text-text">🎯 {title}</div>
        {extra}
        <div className="ml-auto text-xs text-muted">
          {score.total > 0 && (
            <>
              {score.right}/{score.total} right{score.streak >= 3 && <span className="text-good"> · {score.streak} in a row 🔥</span>}
            </>
          )}
        </div>
      </div>
      {intro && <div className="text-sm text-muted">{intro}</div>}
      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="shrink-0">{q.picture}</div>
        <div className="flex-1 w-full flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((o) => {
              const state = !picked ? "" : o === q.answer ? "!border-good !bg-good/15 text-text" : o === picked ? "!border-bad !bg-bad/15" : "opacity-50";
              return (
                <button key={o} className={`btn justify-center ${state}`} onClick={() => answer(o)} disabled={!!picked && o !== picked && o !== q.answer}>
                  {o}
                </button>
              );
            })}
          </div>
          {picked && (
            <div className="fade-in flex flex-col gap-2">
              <div className={`text-sm ${picked === q.answer ? "text-good" : "text-bad"}`}>
                {picked === q.answer ? "✓ Right!" : `✗ It's ${q.answer}.`} {q.explain && <span className="text-muted">{q.explain}</span>}
              </div>
              <button className="btn btn-primary self-start" onClick={next}>
                Next →
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
