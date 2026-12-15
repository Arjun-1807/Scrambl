import { useMemo } from "react";
import { Link } from "react-router-dom";
import { EO_CASES, OCLL_CASES, CP_CASES, EP_CASES } from "./data";
import { caseOf, heldCase, edgeFlipState, hideCorners, headlightSides, AUF } from "./analysis";
import { PLL } from "../../data/pll";
import { AlgCard, B, Contents, Grid, LLPic, Mistakes, Mono, Section, TrainCTA } from "./ui";
import Quiz, { pick } from "./Quiz";

const SECTIONS = [
  { id: "ll-overview", label: "The plan" },
  { id: "ll-eo", label: "Yellow cross" },
  { id: "ll-co", label: "Yellow top" },
  { id: "ll-cp", label: "Corners" },
  { id: "ll-ep", label: "Edges" },
  { id: "ll-practice", label: "Practice" },
];

const OLL_PRESET = "/trainer/oll?preset=" + encodeURIComponent("2-look OLL");
const PLL_PRESET = "/trainer/pll?preset=" + encodeURIComponent("2-look PLL");

function ocllQuiz() {
  const c = pick(OCLL_CASES);
  return {
    picture: <LLPic state={caseOf(c.alg, "", pick(AUF))} mode="oll" size={130} />,
    answer: c.name,
    options: OCLL_CASES.map((x) => x.name),
    explain: c.hold,
  };
}

const NEXT_OPTIONS = ["T perm", "Y perm", "Ua perm", "Ub perm", "H perm", "Z perm"];
function pllStepQuiz() {
  const p = pick(PLL);
  const s = caseOf(p.algs[0], pick(AUF), pick(AUF));
  const hl = headlightSides(s).length;
  const answer = hl === 1 ? "T perm" : hl === 0 ? "Y perm" : `${p.id} perm`;
  const explain =
    hl === 1
      ? "Headlights on exactly one side: fix the corners first. Hold the headlights on the left and do the T perm."
      : hl === 0
        ? "No headlights anywhere: the corners are swapped diagonally. Y perm from any angle."
        : `Headlights on every side, so the corners are done. ${EP_CASES.find((e) => e.id === p.id)!.hold}`;
  return { picture: <LLPic state={s} size={130} />, answer, options: NEXT_OPTIONS, explain };
}

export default function LastLayerLesson() {
  const eoPics = useMemo(() => EO_CASES.map((c) => hideCorners(edgeFlipState([...c.flipped]))), []);
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-col gap-3">
        <div>
          The <B>4-look last layer</B> (4LLL) is the first step from the beginner method towards CFOP. It replaces beginner steps 4–7 with four faster steps and <B>16 algorithms</B>, and you already know some of them. Most people take a week or two to learn it, and it usually takes a big chunk off every solve.
        </div>
        <Contents items={SECTIONS} />
      </div>

      <Section id="ll-overview" kicker="Before you start" title="The plan: orient, then permute">
        <p>
          Hold the cube with the solved first two layers at the bottom and <B>yellow on top</B>. The last layer is solved in two halves, and each half in two "looks" (you look, recognise the case, do one algorithm):
        </p>
        <div className="grid sm:grid-cols-2 gap-2">
          {[
            ["1", "Yellow cross", "Orient the edges", "3 algs, you know 1"],
            ["2", "Whole top yellow", "Orient the corners", "7 algs, you know 1"],
            ["3", "Corners in place", "Permute the corners", "2 algs"],
            ["4", "Edges in place", "Permute the edges", "4 algs"],
          ].map(([n, t, sub, k]) => (
            <div key={n} className="rounded-lg border border-line p-3 flex gap-3 items-center">
              <span className="w-7 h-7 rounded-full bg-accent/20 text-accent grid place-items-center text-sm font-bold shrink-0">{n}</span>
              <div>
                <div className="text-text font-medium">{t}</div>
                <div className="text-xs">
                  {sub} · {k}
                </div>
              </div>
            </div>
          ))}
        </div>
        <p>
          Steps 1 and 2 together are called <B>OLL</B> (orientation of the last layer: making the top yellow), steps 3 and 4 are <B>PLL</B> (permutation: moving the pieces to the right places). Later, full OLL and full PLL do each half in one look instead of two.
        </p>
        <p>
          <B>Words you'll see:</B> <i>headlights</i> are two corner stickers of the same colour on one side, with a different colour between them. A <i>bar</i> is three matching stickers in a row. <i>AUF</i> ("adjust U face") is the U turn at the end, or at the start, to line the top up.
        </p>
        <p>
          Some algs use moves the beginner method didn't: <Mono>f</Mono> (front two layers together), <Mono>r</Mono> (right two layers), <Mono>M</Mono> (middle slice), <Mono>D</Mono> and <Mono>x</Mono> (whole-cube turn). If any are new, check <Link className="text-accent" to="/learn/notation">Notation</Link> first.
        </p>
        <p>
          <B>You don't need all 16 at once.</B> Learn one step at a time, and until you know a step, keep using the beginner method for it. A good order: step 1 (one new alg), step 4 (U perms, used constantly), step 3, then step 2.
        </p>
      </Section>

      <Section id="ll-eo" kicker="Step 1 · orient edges" title="Make a yellow cross">
        <p>
          Look only at the four <B>edge</B> stickers on top and ignore the corners (they're grey in the pictures). There are only four possibilities: a <B>line</B>, an <B>L</B>, a <B>dot</B>, or the cross is already there. If you see exactly one or three yellow edges, the cube has been put together wrongly (a piece was flipped by hand) and can't be solved by turning.
        </p>
        <Grid>
          {EO_CASES.map((c, i) => (
            <AlgCard key={c.id} name={c.name} alg={c.alg} pic={<LLPic state={eoPics[i]} mode="oll" />} hold={c.hold} note={c.id === "line" ? "Same as the yellow cross alg from the beginner method." : c.id === "L" ? "The F … F' sandwich again, with U R U' R' inside instead of R U R' U'." : "Or do the line alg from any side: that always leaves an L, then do the L alg."} />
          ))}
        </Grid>
        <p>
          <B>Why the F … F' sandwich works:</B> F tips the front edge out of the top, the 4-move trigger in the middle swaps things around on the right, and F' brings everything back, except that two edges come back flipped. That's why the line becomes a cross.
        </p>
      </Section>

      <Section id="ll-co" kicker="Step 2 · orient corners" title="Make the whole top yellow (7 cases)">
        <p>
          With the cross done, count how many <B>corners show yellow on top</B>. That count alone narrows it down, then look at <B>where the other yellow stickers point</B>:
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>1 corner on top:</B> Sune or Antisune (a "fish" shape). Put the yellow corner at the front-left: if the front-right corner's yellow faces you, it's Sune. If not, it's Antisune (hold it as in its picture).
          </li>
          <li>
            <B>0 corners on top:</B> H (two pairs of headlights) or Pi (one pair).
          </li>
          <li>
            <B>2 corners on top:</B> U (the two are next to each other, headlights opposite them), T (next to each other, no headlights) or L (diagonal).
          </li>
        </ul>
        <Grid>
          {OCLL_CASES.map((c) => (
            <AlgCard key={c.id} name={c.name} nick={c.nick} alg={c.alg} pic={<LLPic state={caseOf(c.alg)} mode="oll" />} hold={c.hold} note={c.note} />
          ))}
        </Grid>
        <p>
          The pictures show the exact angle to hold the cube. If your top doesn't look like that, turn the top (<Mono>U</Mono>) until it does. That's the AUF before the alg.
        </p>
        <Quiz title="Which case is it?" intro="The top has been turned to a random angle, so first spot the case, then think about how you'd hold it." make={ocllQuiz} />
      </Section>

      <Section id="ll-cp" kicker="Step 3 · permute corners" title="Put the corners in place">
        <p>
          The top is all yellow now. Look at the <B>side stickers of the corners</B> and turn the top to check all four sides for <B>headlights</B> (both corners of a side the same colour).
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>Headlights on every side:</B> corners are already done. Go to step 4.
          </li>
          <li>
            <B>Headlights on exactly one side:</B> two neighbouring corners need swapping. Hold the headlights on the <B>left</B> and do the <B>T perm</B>.
          </li>
          <li>
            <B>No headlights anywhere:</B> two diagonal corners need swapping. Do the <B>Y perm</B> from any angle.
          </li>
        </ul>
        <Grid>
          {CP_CASES.slice(0, 2).map((c) => (
            <AlgCard key={c.id} name={c.name} alg={c.alg} pic={<LLPic state={heldCase(c.alg)} arrows />} hold={c.hold} note={c.id === "T" ? "It starts with the 4-moves. It also swaps two edges: fine, step 4 sorts the edges out." : "Long but in two halves: F R U' R' U' R U R' F' and then R U R' U' R' F R F'."} />
          ))}
        </Grid>
        <p>
          <B>Alternative:</B> some people use the Aa perm (<Mono>{CP_CASES[2].alg}</Mono>) instead of the T perm, holding the headlights at the back. It only moves corners, so step 4 is sometimes skipped. Either is fine; the T perm is easier to learn first.
        </p>
      </Section>

      <Section id="ll-ep" kicker="Step 4 · permute edges" title="Put the edges in place">
        <p>
          With the corners done, turn the top until the corners line up with the sides. Now look for a side that's completely solved (a <B>bar</B> of three).
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>One solved side:</B> a U perm. Put the solved side at the back, then look at the front edge: does its colour belong on the right (<B>Ua</B>) or the left (<B>Ub</B>)?
          </li>
          <li>
            <B>No solved side:</B> H perm if each edge belongs opposite (front edge has the back colour), Z perm if they swap with a neighbour.
          </li>
        </ul>
        <Grid>
          {EP_CASES.map((c) => (
            <AlgCard key={c.id} name={c.name} alg={c.alg} pic={<LLPic state={heldCase(c.alg)} arrows />} hold={c.hold} note={c.note} />
          ))}
        </Grid>
        <p>
          <B>M moves:</B> hold the cube with your thumbs on the front and flick the middle layer with a ring finger on the back; <Mono>M2</Mono> is two quick flicks. <B>▶ Show me</B> says which finger does each move.
        </p>
        <Quiz title="What's the next alg?" intro="A random last layer with the top already yellow. Using only the 2-look algs, what do you do first?" make={pllStepQuiz} />
      </Section>

      <Section id="ll-practice" kicker="Practice" title="Making it stick">
        <Mistakes
          items={[
            <>
              Holding the case at the wrong angle. The alg only works from the angle in the picture: turn the top until it matches, <i>then</i> start.
            </>,
            <>
              Mixing up <Mono>F</Mono> and <Mono>f</Mono> (one layer vs two) in the dot alg.
            </>,
            <>Stopping in the middle of an alg to look. Learn it slowly until your hands do it in one go; speed comes later.</>,
            <>Learning all 16 in one evening. Two or three new algs a day, practised until you don't have to think, beats sixteen half-remembered ones.</>,
          ]}
        />
        <p>
          In the trainer, pick the cases you're learning and press <B>Train</B>: you get a real scramble that ends in one of them, and the timer tracks how fast you recognise and solve it. Mark each case <B>learning</B> → <B>learned</B> as it sticks. (The trainer's pictures colour the top with the first colour of your colour scheme, white by default; the shapes are the same.)
        </p>
        <TrainCTA to={OLL_PRESET} title="2-look OLL">
          Steps 1 and 2: the yellow cross and yellow top cases.
        </TrainCTA>
        <TrainCTA to={PLL_PRESET} title="2-look PLL">
          Steps 3 and 4: T, Y (and Aa), the U perms, H and Z.
        </TrainCTA>
        <p>
          Comfortable with all 16? Next up is <Link className="text-accent" to="/learn/f2l">Cross &amp; F2L</Link>, the biggest speed-up in CFOP.
        </p>
      </Section>
    </div>
  );
}
