import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { applyAlg, countMoves } from "../../cube/cube.ts";
import { PLL, PLL_2LOOK } from "../../data/pll";
import { OLL, OLL_2LOOK } from "../../data/oll";
import { caseOf, heldCase, edgePattern, headlightSides, sideLook, LOOK_TEXT, AUF } from "./analysis";
import { AlgCard, B, Contents, LLPic, Mistakes, Mono, Section, SidesPic, TrainCTA } from "./ui";
import Quiz, { optionsFrom, pick } from "./Quiz";

const SECTIONS = [
  { id: "full-when", label: "When and how" },
  { id: "full-pll", label: "PLL recognition" },
  { id: "full-pll-cases", label: "All 21 PLLs" },
  { id: "full-oll", label: "OLL recognition" },
  { id: "full-oll-learn", label: "Learning OLL" },
  { id: "full-practice", label: "Practice" },
];

const Y = ["", "y", "y2", "y'"];

// ---------- PLL ----------

type Family = "edges" | "adjacent" | "diagonal";
const FAMILY_TEXT: Record<Family, { title: string; text: string }> = {
  edges: { title: "Edges only", text: "Headlights on all four sides: the corners are already solved, only edges move." },
  adjacent: { title: "Adjacent corner swap", text: "Headlights on exactly one side: two neighbouring corners swap (the A perms cycle three, which looks the same)." },
  diagonal: { title: "Diagonal corner swap", text: "No headlights anywhere: corners swap across the diagonal (the E perm swaps two pairs)." },
};
const familyOf = (alg: string): Family => {
  const n = headlightSides(caseOf(alg)).length;
  return n === 4 ? "edges" : n === 1 ? "adjacent" : "diagonal";
};
const PLL_FAMILY = Object.fromEntries(PLL.map((p) => [p.id, familyOf(p.algs[0])])) as Record<string, Family>;
const LEARN_ORDER = [
  { title: "From 2-look", ids: PLL_2LOOK, why: "You already know these." },
  { title: "J and T relatives", ids: ["Ja", "Jb", "Ab", "F"], why: "Short and fast, and the J perms come up often." },
  { title: "R perms", ids: ["Ra", "Rb"], why: "Similar to J perms, slightly longer." },
  { title: "Diagonal swaps", ids: ["V", "Na", "Nb", "E"], why: "Rarer; the N perms are long but repetitive." },
  { title: "G perms", ids: ["Ga", "Gb", "Gc", "Gd"], why: "Four similar cases that are the hardest to tell apart, so learn them last." },
];

/** "front: headlights · right: 2-block on the left" for what you see from the front-right. */
function twoSides(state: ReturnType<typeof caseOf>) {
  return `Front: ${LOOK_TEXT[sideLook(state, "front")]} · Right: ${LOOK_TEXT[sideLook(state, "right")]}`;
}

function PllDetail({ id }: { id: string }) {
  const p = PLL.find((x) => x.id === id)!;
  const views = useMemo(() => Y.map((y) => applyAlg(heldCase(p.algs[0]), y)), [p]);
  return (
    <div className="flex flex-col gap-3 fade-in">
      <AlgCard name={`${p.id} perm`} alg={p.algs[0]} pic={<LLPic state={heldCase(p.algs[0])} arrows />} hold={`${FAMILY_TEXT[PLL_FAMILY[p.id]].title}. The arrows show where each piece goes.`} />
      <div className="text-sm text-muted">What it looks like from each side, with only the front and right visible (as during a solve):</div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {views.map((s, i) => (
          <div key={i} className="rounded-lg border border-line p-2 flex flex-col items-center gap-1">
            <SidesPic state={s} size={104} />
            <div className="text-[11px] text-muted text-center leading-snug">{twoSides(s)}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function PllGallery() {
  const [open, setOpen] = useState("T");
  return (
    <div className="flex flex-col gap-4">
      {(Object.keys(FAMILY_TEXT) as Family[]).map((f) => (
        <div key={f} className="flex flex-col gap-2">
          <div>
            <span className="font-semibold text-text">{FAMILY_TEXT[f].title}</span> <span className="text-xs">· {FAMILY_TEXT[f].text}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {PLL.filter((p) => PLL_FAMILY[p.id] === f).map((p) => (
              <button key={p.id} className={`rounded-lg border p-1.5 flex flex-col items-center gap-0.5 transition-colors ${open === p.id ? "border-accent bg-accent/10" : "border-line hover:border-accent/50"}`} onClick={() => setOpen(p.id)}>
                <LLPic state={heldCase(p.algs[0])} size={56} arrows />
                <span className="text-xs text-text">{p.id}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <PllDetail id={open} />
    </div>
  );
}

function PllQuiz() {
  const [view, setView] = useState<"sides" | "top">("sides");
  const make = () => {
    const p = pick(PLL);
    const s = caseOf(p.algs[0], pick(AUF), pick(AUF));
    // same-family names make the choice harder, as in a real solve
    const fam = PLL.filter((x) => PLL_FAMILY[x.id] === PLL_FAMILY[p.id]).map((x) => x.id);
    return {
      picture: view === "sides" ? <SidesPic state={s} size={140} /> : <LLPic state={s} size={130} />,
      answer: p.id,
      options: optionsFrom(p.id, fam.length >= 4 ? fam : PLL.map((x) => x.id)),
      explain: `${FAMILY_TEXT[PLL_FAMILY[p.id]].title}. ${view === "sides" ? twoSides(s) + "." : ""}`,
    };
  };
  return (
    <Quiz
      key={view}
      title="Name the PLL"
      intro="Any PLL, any angle. The choices are from the same family, so you have to look closely."
      make={make}
      extra={
        <div className="flex gap-1">
          <button className={`chip ${view === "sides" ? "chip-on" : ""}`} onClick={() => setView("sides")}>
            Two sides
          </button>
          <button className={`chip ${view === "top" ? "chip-on" : ""}`} onClick={() => setView("top")}>
            Top view
          </button>
        </div>
      }
    />
  );
}

// ---------- OLL ----------

const EDGE_TEXT = { cross: "Cross (edges done)", line: "Line", L: "L shape", dot: "Dot (no edges)" } as const;
const OLL_EDGES = Object.fromEntries(OLL.map((o) => [o.id, edgePattern(caseOf(o.algs[0]))])) as Record<string, keyof typeof EDGE_TEXT>;
const OLL_GROUPS = [...new Set(OLL.map((o) => o.group))];
const SHORT_OLL = OLL.filter((o) => !OLL_2LOOK.includes(o.id) && countMoves(o.algs[0]) <= 9);
const TRIGGERS = [
  { name: "Sexy move", alg: "R U R' U'", text: "The 4-moves from the beginner method. The most common trigger of all." },
  { name: "Sledgehammer", alg: "R' F R F'", text: "Often right after a sexy move." },
  { name: "F sandwich", alg: "F R U R' U' F'", text: "The yellow cross alg: a sexy move between F and F'." },
  { name: "Wide sexy", alg: "r U R' U'", text: "The 4-moves with a wide r: moves an edge as well." },
];
const triggerCount = (t: string) => OLL.filter((o) => ` ${o.algs[0]} `.includes(` ${t} `)).length;

function ollQuiz() {
  const o = pick(OLL);
  return {
    picture: <LLPic state={caseOf(o.algs[0], "", pick(AUF))} mode="oll" size={130} />,
    answer: o.group,
    options: optionsFrom(o.group, OLL_GROUPS),
    explain: `${o.name}. Edges: ${EDGE_TEXT[OLL_EDGES[o.id]].toLowerCase()}.`,
  };
}

function OllGallery() {
  const [open, setOpen] = useState<string | null>(null);
  const o = open ? OLL.find((x) => x.id === open) : null;
  return (
    <div className="flex flex-col gap-4">
      {(Object.keys(EDGE_TEXT) as (keyof typeof EDGE_TEXT)[]).map((e) => {
        const cases = OLL.filter((x) => OLL_EDGES[x.id] === e);
        const groups = [...new Set(cases.map((x) => x.group))];
        return (
          <div key={e} className="flex flex-col gap-2">
            <div className="font-semibold text-text">
              {EDGE_TEXT[e]} <span className="text-xs text-muted font-normal">· {cases.length} cases</span>
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-2">
              {groups.map((g) => (
                <div key={g} className="flex flex-col gap-1">
                  <div className="text-xs">{g}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {cases
                      .filter((x) => x.group === g)
                      .map((x) => (
                        <button key={x.id} title={x.name} className={`rounded-lg border p-1 flex flex-col items-center transition-colors ${open === x.id ? "border-accent bg-accent/10" : "border-line hover:border-accent/50"}`} onClick={() => setOpen(open === x.id ? null : x.id)}>
                          <LLPic state={caseOf(x.algs[0])} mode="oll" size={44} />
                          <span className="text-[10px] text-text">{x.id}</span>
                        </button>
                      ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
      {o && <AlgCard key={o.id} name={o.name} nick={o.group} alg={o.algs[0]} pic={<LLPic state={caseOf(o.algs[0])} mode="oll" />} hold={`Edges: ${EDGE_TEXT[OLL_EDGES[o.id]].toLowerCase()}. ${countMoves(o.algs[0])} moves.`} />}
    </div>
  );
}

export default function OllPllLesson() {
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-col gap-3">
        <div>
          Full CFOP finishes the last layer in <B>two looks</B>: one OLL alg makes the top yellow, one PLL alg solves the rest. That's 57 + 21 = 78 algorithms, so it's a long project. Most people spread it over months, and the real skill to learn is <B>recognition</B>: knowing which case it is in a split second.
        </div>
        <Contents items={SECTIONS} />
      </div>

      <Section id="full-when" kicker="Before you start" title="When to learn them, and how">
        <p>
          Get comfortable with the <Link className="text-accent" to="/learn/last-layer">4-look last layer</Link> and <Link className="text-accent" to="/learn/f2l">intuitive F2L</Link> first. F2L is still where most of your time goes, so better F2L beats more algorithms until you're fairly fast.
        </p>
        <p>
          <B>PLL first.</B> There are only 21, you already know about a third of them from 2-look, every solve has one (apart from a lucky skip, 1 in 72), and each one replaces two algs with one. <B>Then OLL</B>, a group at a time, keeping 2-look OLL as the fallback for the cases you don't know yet.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            Two or three new algs at a time. Drill them slowly until your hands know them, then add the next ones.
          </li>
          <li>Recognition before speed: you should be able to name a case before you start turning.</li>
          <li>
            Review old ones. The trainer's <B>Recap</B> mode gives every selected case once, so nothing gets forgotten.
          </li>
          <li>Pick algs that suit your hands. The trainer lists alternatives and lets you add your own.</li>
        </ul>
      </Section>

      <Section id="full-pll" kicker="PLL" title="Recognising PLLs from two sides">
        <p>
          During a solve you can only see the <B>front and right</B> without turning the cube. Turning the top to look around costs time and makes you lose track, so the goal is to name the PLL from those two sides. Every case can be told apart this way. The things to look for:
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>Headlights:</B> both corners of a side the same colour. Tells you the family straight away (see below).
          </li>
          <li>
            <B>Blocks:</B> a corner and the edge next to it matching (2 in a row). <B>Bar:</B> a whole side the same colour.
          </li>
          <li>
            <B>Relations between the two sides:</B> e.g. the colour of the front edge matching a corner on the right, or two opposite colours next to each other.
          </li>
        </ul>
        <p>
          Start from the corners: are there headlights on one of the two visible sides? That decides the family. Then the edges and blocks narrow it down to one case.
        </p>
        <PllQuiz />
      </Section>

      <Section id="full-pll-cases" kicker="PLL" title="All 21 PLLs by family">
        <p>Tap a case to see its algorithm and what it looks like from each of the four sides.</p>
        <PllGallery />
        <div className="flex flex-col gap-2">
          <div className="font-semibold text-text">A good order to learn them</div>
          {LEARN_ORDER.map((g, i) => (
            <div key={g.title} className="flex gap-3 items-start">
              <span className="w-6 h-6 rounded-full bg-accent/20 text-accent grid place-items-center text-xs font-bold shrink-0">{i + 1}</span>
              <div>
                <span className="text-text">{g.title}:</span> <span className="font-mono text-accent">{g.ids.join(", ")}</span> <span className="text-xs">· {g.why}</span>
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section id="full-oll" kicker="OLL" title="Recognising OLLs: edges first, then the shape">
        <p>
          57 cases sounds like a lot, but you never have to search all of them. Look at the top in two steps:
        </p>
        <ol className="list-decimal pl-5 flex flex-col gap-1">
          <li>
            <B>The edges:</B> how many of the four edges are yellow on top? A cross, a line, an L, or none (a dot). This splits the cases into four groups.
          </li>
          <li>
            <B>The corners make the shape:</B> together with the edges, the yellow stickers form a picture (a T, a P, a fish, a lightning bolt…). Each named shape is a small group of 2–8 cases, often mirrors of each other.
          </li>
        </ol>
        <p>Then the yellow stickers on the <B>sides</B> tell the cases within a group apart, and how to hold them. Tap any case to see its alg.</p>
        <OllGallery />
        <Quiz title="Which shape group?" intro="A random OLL from any angle. Which group does it belong to? (Check the edges first.)" make={ollQuiz} />
      </Section>

      <Section id="full-oll-learn" kicker="OLL" title="Learning 57 without getting lost">
        <p>
          <B>Learn by group,</B> not by number. Cases in a group look alike and their algs are often related: mirrors (the same thing done with the left hand) or inverses (the same moves backwards). Learning them side by side makes both easier and stops you mixing them up.
        </p>
        <p>
          <B>Spot the triggers.</B> Most OLLs are built from a few short chunks. Once your hands know them, a 12-move alg is really 3 or 4 chunks. In the trainer, turn on <B>(triggers)</B> under <B>More options</B> to see them bracketed in every alg.
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {TRIGGERS.map((t) => (
            <div key={t.name} className="rounded-lg border border-line p-3">
              <div className="flex items-baseline gap-2">
                <span className="text-text font-medium">{t.name}</span>
                <Mono>{t.alg}</Mono>
              </div>
              <div className="text-xs">
                {t.text} In {triggerCount(t.alg)} of the 57 algs here.
              </div>
            </div>
          ))}
        </div>
        <p>
          <B>Suggested order:</B> the cases you already know from 2-look, then the short ones that aren't in 2-look ({SHORT_OLL.length} algs of 9 moves or fewer: <span className="font-mono text-text">{SHORT_OLL.map((o) => o.id).join(", ")}</span>), then one shape group at a time. Leave the <B>dot cases</B> for last: they're the longest, and 2-look handles them well enough in the meantime.
        </p>
      </Section>

      <Section id="full-practice" kicker="Practice" title="Train them">
        <Mistakes
          items={[
            <>Learning too many at once. You'll forget them within a week. A few at a time, reviewed often, sticks.</>,
            <>Recognising by colours instead of shapes. "Headlights on the left" works with any colour; "red on the left" doesn't.</>,
            <>Turning the top to look around before recognising a PLL. Practise two-sided recognition, even if it's slower at first.</>,
            <>
              Skipping <B>Recognition</B> mode in the trainer: it shows a case, you name it, nothing to solve. It's the fastest way to train recognition.
            </>,
          ]}
        />
        <TrainCTA to="/trainer/pll" title="PLL">
          All 21. Select the ones you're learning and press Train, Recap or Recognition.
        </TrainCTA>
        <TrainCTA to="/trainer/oll" title="OLL">
          All 57, grouped by shape. Learn a group, then add the next.
        </TrainCTA>
        <p>
          After that: look-ahead and efficient F2L make the biggest difference. See the <Link className="text-accent" to="/learn/path">learning path</Link>.
        </p>
      </Section>
    </div>
  );
}
