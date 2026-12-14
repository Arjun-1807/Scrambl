import { useMemo, useState } from "react";
import { useScheme, usePairImages, usePairCards, review, SUGGESTIONS, defaultSound, pairSound, useSoundStyle, speak, pairWord, type PairImage, type SoundStyle } from "./useBld";
import { useUI } from "../lib/ui";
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
  const [style, setStyle] = useSoundStyle();
  const [first, setFirst] = useState(alphabet[0]);
  const [query, setQuery] = useState("");
  const [bulk, setBulk] = useState(false);
  const done = Object.values(images).filter((x) => x.word).length;
  const total = alphabet.length * alphabet.length;
  const update = (pair: string, patch: Partial<PairImage>) => setImages((m) => ({ ...m, [pair]: { ...m[pair], ...patch } }));

  const rows = query
    ? alphabet.split("").flatMap((a) => alphabet.split("").map((b) => a + b)).filter((p) => p.includes(query.toUpperCase()) || [images[p]?.word ?? "", ...(images[p]?.mine ?? [])].some((w) => w.toLowerCase().includes(query.toLowerCase())))
    : alphabet.split("").map((b) => first + b);

  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-col gap-2">
        <div>
          Give every letter pair a <b className="text-text">word</b> you can picture (AB → abbey). During memo you turn the letters into pictures and link them into a little story. Tap a suggestion, or type your own word and press <b className="text-text">Enter</b> to add it. Your own words always come first. {done}/{total} pairs have a word.
        </div>
        <div>
          The <b className="text-text">sound</b> is for saying the pair quickly in your head instead of picturing it. By default it is made from the letters themselves: <span className="font-mono text-text">AF → "af"</span>, <span className="font-mono text-text">BA → "ba"</span>, two consonants get a short "u" between them: <span className="font-mono text-text">BD → "bud"</span>. C sounds like "ch" so it never sounds like K. Type over any sound to use your own.
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs">Default sounds:</span>
          <button className={`chip ${style === "syllable" ? "chip-on" : ""}`} onClick={() => setStyle("syllable")}>
            Short syllables (af, bud)
          </button>
          <button className={`chip ${style === "names" ? "chip-on" : ""}`} onClick={() => setStyle("names")}>
            Letter names (ay eff)
          </button>
          <span className="flex-1" />
          <button className={`chip ${bulk ? "chip-on" : ""}`} onClick={() => setBulk(!bulk)}>
            Import / export my list
          </button>
        </div>
      </div>
      {bulk && <BulkPairs onClose={() => setBulk(false)} />}
      <div className="flex flex-wrap gap-1 items-center">
        {alphabet.split("").map((a) => (
          <button key={a} className={`chip !px-2.5 font-mono ${first === a && !query ? "chip-on" : ""}`} onClick={() => { setFirst(a); setQuery(""); }}>
            {a}
          </button>
        ))}
        <input className="input !w-48 !py-1 text-sm ml-auto" placeholder="Search pair or word" value={query} onChange={(e) => setQuery(e.target.value)} />
      </div>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-2">
        {rows.map((p) => (
          <PairCard key={p} pair={p} img={images[p] ?? {}} style={style} update={(patch) => update(p, patch)} />
        ))}
      </div>
    </div>
  );
}

function PairCard({ pair, img, style, update }: { pair: string; img: PairImage; style: SoundStyle; update: (patch: Partial<PairImage>) => void }) {
  const [draft, setDraft] = useState("");
  const mine = img.mine ?? [];
  const sugg = (SUGGESTIONS[pair] ?? []).filter((w) => !mine.some((m) => m.toLowerCase() === w.toLowerCase()));
  const sound = img.sound || defaultSound(pair, style);
  const add = () => {
    const w = draft.trim();
    if (!w) return;
    update({ mine: mine.some((m) => m.toLowerCase() === w.toLowerCase()) ? mine : [...mine, w], word: img.word || w });
    setDraft("");
  };
  const removeMine = (w: string) => update({ mine: mine.filter((m) => m !== w), word: img.word === w ? undefined : img.word });
  return (
    <div className="card p-3 flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <span className="font-mono font-bold text-xl w-10">{pair}</span>
        <div className="flex-1 min-w-0">
          <div className="text-[10px] text-muted uppercase tracking-wide">image</div>
          <div className={`truncate ${img.word ? "font-medium" : "text-muted italic"}`}>{img.word || (sugg[0] ? `${sugg[0]} (suggested)` : "none yet")}</div>
        </div>
        <button className="btn btn-sm btn-ghost" title="Say it" onClick={() => speak(img.word || sugg[0] || sound)}>
          🔊
        </button>
      </div>
      <div className="flex flex-wrap gap-1">
        {mine.map((w) => (
          <span key={w} className={`chip !text-[11px] !pr-1 border-accent/50 ${img.word === w ? "chip-on" : ""}`}>
            <button onClick={() => update({ word: w })}>{w}</button>
            <button className="ml-1 opacity-60 hover:opacity-100" title="Remove my word" onClick={() => removeMine(w)}>
              ×
            </button>
          </span>
        ))}
        {sugg.slice(0, 6).map((w) => (
          <button key={w} className={`chip !text-[11px] ${img.word === w ? "chip-on" : ""}`} onClick={() => update({ word: img.word === w ? undefined : w })}>
            {w}
          </button>
        ))}
      </div>
      <input
        className="input !py-1 text-sm"
        placeholder="Add your own word, press Enter"
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && add()}
        onBlur={add}
      />
      <div className="flex items-center gap-2 text-xs text-muted">
        <span className="w-10">sound</span>
        <input className="input !py-0.5 !text-xs flex-1" value={img.sound ?? ""} placeholder={defaultSound(pair, style)} onChange={(e) => update({ sound: e.target.value || undefined })} />
        <button className="hover:text-accent" onClick={() => speak(sound)}>
          ▶ play
        </button>
      </div>
    </div>
  );
}

/** Paste or copy your whole list: one pair per line, "AB: word | sound" (sound optional). */
function BulkPairs({ onClose }: { onClose: () => void }) {
  const [images, setImages] = usePairImages();
  const toast = useUI((x) => x.showToast);
  const exported = Object.entries(images)
    .filter(([, v]) => v.word || v.sound || v.mine?.length)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}: ${[v.word, ...(v.mine ?? []).filter((m) => m !== v.word)].filter(Boolean).join(", ")}${v.sound ? ` | ${v.sound}` : ""}`)
    .join("\n");
  const [text, setText] = useState(exported);
  function apply() {
    let n = 0;
    const next = { ...images };
    for (const line of text.split("\n")) {
      const m = line.match(/^\s*([A-Za-z]{2})\s*[:=\-\t ]\s*([^|]*?)\s*(?:\|\s*(.*?))?\s*$/);
      if (!m) continue;
      const pair = m[1].toUpperCase();
      const words = m[2].split(",").map((w) => w.trim()).filter(Boolean);
      const cur = next[pair] ?? {};
      const mine = [...(cur.mine ?? [])];
      for (const w of words) if (!mine.some((x) => x.toLowerCase() === w.toLowerCase())) mine.push(w);
      next[pair] = { ...cur, mine, word: words[0] ?? cur.word, sound: m[3] ? m[3] : cur.sound };
      n++;
    }
    setImages(next);
    toast(`Imported ${n} pairs`);
    onClose();
  }
  return (
    <div className="card p-4 flex flex-col gap-2">
      <div className="text-sm text-muted">
        One pair per line: <span className="font-mono text-text">AB: abbey, album | ab</span>. The first word becomes the pair's image, the others are kept as your extra words, and the part after <span className="font-mono">|</span> is the sound (optional). Paste your own list here, or copy this one to keep a backup.
      </div>
      <textarea className="input font-mono text-xs h-48" value={text} onChange={(e) => setText(e.target.value)} placeholder={"AB: abbey\nAC: acorn | ak\nAD: adder, admiral"} />
      <div className="flex gap-2">
        <button className="btn btn-primary btn-sm" onClick={apply}>
          Import
        </button>
        <button className="btn btn-sm" onClick={() => { navigator.clipboard.writeText(text); toast("Copied"); }}>
          Copy
        </button>
        <button className="btn btn-sm btn-ghost" onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

function Cards() {
  const [scheme] = useScheme();
  const alphabet = scheme.edges;
  const [images] = usePairImages();
  const [cards, setCards] = usePairCards();
  const [style] = useSoundStyle();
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
                <div className="text-sm text-muted">sound: {pairSound(images, current, style)}</div>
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
