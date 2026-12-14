import { useMemo, useState } from "react";
import { useScheme, usePairImages, usePairCards, review, SUGGESTIONS, defaultSound, speak, pairWord } from "./useBld";
import { fmt } from "../lib/time";

type Tab = "images" | "cards" | "drill";

export default function PairsPage() {
  const [tab, setTab] = useState<Tab>("images");
  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-2 flex-wrap">
        {(
          [
            ["images", "Pair images & sounds"],
            ["cards", "Flashcards (spaced repetition)"],
            ["drill", "Memo drill"],
          ] as [Tab, string][]
        ).map(([t, l]) => (
          <button key={t} className={`chip ${tab === t ? "chip-on" : ""}`} onClick={() => setTab(t)}>
            {l}
          </button>
        ))}
      </div>
      {tab === "images" && <Images />}
      {tab === "cards" && <Cards />}
      {tab === "drill" && <Drill />}
    </div>
  );
}

function Images() {
  const [scheme] = useScheme();
  const alphabet = scheme.edges;
  const [images, setImages] = usePairImages();
  const [first, setFirst] = useState(alphabet[0]);
  const [query, setQuery] = useState("");
  const done = Object.values(images).filter((x) => x.word).length;
  const total = alphabet.length * alphabet.length;
  const update = (pair: string, patch: { word?: string; sound?: string }) => setImages((m) => ({ ...m, [pair]: { ...m[pair], ...patch } }));

  const rows = query
    ? alphabet.split("").flatMap((a) => alphabet.split("").map((b) => a + b)).filter((p) => p.includes(query.toUpperCase()) || (images[p]?.word ?? "").toLowerCase().includes(query.toLowerCase()))
    : alphabet.split("").map((b) => first + b);

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted">
        Turn every letter pair into something you can picture (a <b className="text-text">word/image</b>) or say (a <b className="text-text">sound</b>). During memo you link the images into a story or place them along a journey. Suggestions come from a dictionary; pick one or type your own. Sounds are one-syllable codes (first letter → consonant, second → vowel) that you can read out loud, useful for audio memo of edges. {done}/{total} images chosen.
      </div>
      <div className="flex flex-wrap gap-1 items-center">
        {alphabet.split("").map((a) => (
          <button key={a} className={`chip !px-2.5 font-mono ${first === a && !query ? "chip-on" : ""}`} onClick={() => { setFirst(a); setQuery(""); }}>
            {a}
          </button>
        ))}
        <input className="input !w-48 !py-1 text-sm ml-auto" placeholder="Search pair or word" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2">
        {rows.map((p) => {
          const img = images[p] ?? {};
          const sugg = SUGGESTIONS[p] ?? [];
          const sound = img.sound || defaultSound(p, alphabet);
          return (
            <div key={p} className="card p-3 flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-xl w-10">{p}</span>
                <input className="input !py-1 text-sm" placeholder={sugg[0] ?? "your image"} value={img.word ?? ""} onChange={(e) => update(p, { word: e.target.value })} />
                <button className="btn btn-sm btn-ghost" title="Speak" onClick={() => speak(img.word || sound)}>
                  🔊
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {sugg.slice(0, 6).map((w) => (
                  <button key={w} className={`chip !text-[11px] ${img.word === w ? "chip-on" : ""}`} onClick={() => update(p, { word: w })}>
                    {w}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 text-xs text-muted">
                sound
                <input className="input !py-0.5 !text-xs !w-28" value={img.sound ?? ""} placeholder={defaultSound(p, alphabet)} onChange={(e) => update(p, { sound: e.target.value })} />
                <button className="hover:text-accent" onClick={() => speak(sound)}>
                  play
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Cards() {
  const [scheme] = useScheme();
  const alphabet = scheme.edges;
  const [images] = usePairImages();
  const [cards, setCards] = usePairCards();
  const [onlyMine, setOnlyMine] = useState(true);
  const [revealed, setRevealed] = useState(false);
  const [newPerSession, setNewPerSession] = useState(20);
  const allPairs = useMemo(() => alphabet.split("").flatMap((a) => alphabet.split("").map((b) => a + b)), [alphabet]);
  const pool = onlyMine ? allPairs.filter((p) => images[p]?.word) : allPairs;
  const now = Date.now();
  const due = pool.filter((p) => cards[p] && cards[p].due <= now).sort((a, b) => cards[a].due - cards[b].due);
  const fresh = pool.filter((p) => !cards[p]).slice(0, newPerSession);
  const queue = [...due, ...fresh];
  const current = queue[0];
  const learned = pool.filter((p) => cards[p] && cards[p].interval >= 7).length;

  function grade(g: number) {
    if (!current) return;
    setCards((c) => ({ ...c, [current]: review(c[current], g) }));
    setRevealed(false);
  }

  return (
    <div className="grid md:grid-cols-[1fr_280px] gap-4">
      <div className="card p-8 flex flex-col items-center gap-5 min-h-80 justify-center">
        {current ? (
          <>
            <div className="text-xs text-muted">{cards[current] ? "review" : "new"}</div>
            <div className="font-mono font-bold text-7xl">{current}</div>
            {revealed ? (
              <div className="flex flex-col items-center gap-4 fade-in">
                <div className="text-2xl">{pairWord(images, current) || "—"}</div>
                <div className="text-sm text-muted">sound: {images[current]?.sound || defaultSound(current, alphabet)}</div>
                <div className="flex gap-2">
                  {["Again", "Hard", "Good", "Easy"].map((l, g) => (
                    <button key={l} className={`btn ${g === 2 ? "btn-primary" : ""}`} onClick={() => grade(g)}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <button className="btn btn-primary" onClick={() => setRevealed(true)}>
                Show image
              </button>
            )}
          </>
        ) : (
          <div className="text-center text-muted">
            Nothing due right now. {onlyMine && pool.length === 0 ? "Choose images on the Pair images tab first (or include all pairs)." : "Come back later!"}
          </div>
        )}
      </div>
      <div className="card p-4 flex flex-col gap-3 text-sm">
        <div className="font-semibold">Deck</div>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={onlyMine} onChange={(e) => setOnlyMine(e.target.checked)} /> Only pairs with my images
        </label>
        <label className="flex items-center gap-2">
          New cards per session
          <input className="input !w-16 !py-0.5" type="number" min={0} max={200} value={newPerSession} onChange={(e) => setNewPerSession(Number(e.target.value))} />
        </label>
        <div className="text-muted">
          {due.length} due · {fresh.length} new · {learned}/{pool.length} mature
        </div>
        <div className="text-xs text-muted">Grades schedule the next review (SM-2): Again shows it again in a minute; Good roughly doubles the gap each time.</div>
      </div>
    </div>
  );
}

function Drill() {
  const [scheme] = useScheme();
  const alphabet = scheme.edges;
  const [images] = usePairImages();
  const [count, setCount] = useState(6);
  const [phase, setPhase] = useState<"setup" | "memo" | "recall" | "result">("setup");
  const [seq, setSeq] = useState<string[]>([]);
  const [t0, setT0] = useState(0);
  const [memoTime, setMemoTime] = useState(0);
  const [answer, setAnswer] = useState("");
  const [showWords, setShowWords] = useState(true);

  function start() {
    const s = Array.from({ length: count }, () => alphabet[Math.floor(Math.random() * 24)] + alphabet[Math.floor(Math.random() * 24)]);
    setSeq(s);
    setT0(performance.now());
    setPhase("memo");
    setAnswer("");
  }
  const norm = (x: string) => x.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const correct = norm(answer) === seq.join("");
  let right = 0;
  const ans = norm(answer);
  seq.forEach((p, i) => ans.slice(i * 2, i * 2 + 2) === p && right++);

  return (
    <div className="card p-6 flex flex-col items-center gap-5 min-h-80">
      {phase === "setup" && (
        <>
          <div className="text-sm text-muted max-w-lg text-center">Memorise a random list of letter pairs as fast as you can, then type them back. A typical 3BLD solve has 5-6 edge pairs and 4 corner pairs.</div>
          <label className="flex items-center gap-2">
            Pairs
            <input className="input !w-20" type="number" min={1} max={30} value={count} onChange={(e) => setCount(Number(e.target.value))} />
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={showWords} onChange={(e) => setShowWords(e.target.checked)} /> Show my images under the letters
          </label>
          <button className="btn btn-primary" onClick={start}>
            Start
          </button>
        </>
      )}
      {phase === "memo" && (
        <>
          <div className="flex flex-wrap gap-3 justify-center">
            {seq.map((p, i) => (
              <div key={i} className="card px-4 py-2 text-center">
                <div className="font-mono font-bold text-3xl">{p}</div>
                {showWords && <div className="text-xs text-muted">{pairWord(images, p)}</div>}
              </div>
            ))}
          </div>
          <button
            className="btn btn-primary"
            onClick={() => {
              setMemoTime(performance.now() - t0);
              setPhase("recall");
            }}
          >
            Done memorising
          </button>
        </>
      )}
      {phase === "recall" && (
        <>
          <div className="text-sm text-muted">Type all {count} pairs in order</div>
          <input className="input !w-96 font-mono uppercase text-xl text-center" autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} onKeyDown={(e) => e.key === "Enter" && setPhase("result")} />
          <button className="btn btn-primary" onClick={() => setPhase("result")}>
            Check
          </button>
        </>
      )}
      {phase === "result" && (
        <>
          <div className={`text-3xl font-bold ${correct ? "text-good" : "text-warn"}`}>
            {right}/{count} pairs correct
          </div>
          <div className="text-muted">memo time {fmt(memoTime, 2)} · {fmt(memoTime / count, 2)} per pair</div>
          <div className="font-mono">{seq.join(" ")}</div>
          <button className="btn btn-primary" onClick={start}>
            Again
          </button>
          <button className="btn" onClick={() => setPhase("setup")}>
            Settings
          </button>
        </>
      )}
    </div>
  );
}
