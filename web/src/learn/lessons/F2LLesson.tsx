import { useState } from "react";
import { Link } from "react-router-dom";
import { F2L_BASIC, F2L_SETUP, CROSS_EXAMPLE } from "./data";
import { AlgCard, B, Contents, F2LPic, Grid, Mistakes, Mono, Section, TrainCTA } from "./ui";
import Quiz, { pick } from "./Quiz";
import CubePlayer from "../CubePlayer";

const SECTIONS = [
  { id: "f2l-why", label: "Why CFOP" },
  { id: "f2l-cross", label: "Cross on the bottom" },
  { id: "f2l-pairs", label: "Pairs and slots" },
  { id: "f2l-basic", label: "Basic inserts" },
  { id: "f2l-setup", label: "Setting up a pair" },
  { id: "f2l-flow", label: "Other slots & look-ahead" },
  { id: "f2l-practice", label: "Practice" },
];

function insertQuiz() {
  const d = pick(F2L_BASIC);
  return {
    picture: <F2LPic alg={d.alg} size={130} />,
    answer: d.alg,
    options: F2L_BASIC.map((x) => x.alg),
    explain: d.text,
  };
}

function CrossExample() {
  const [nonce, setNonce] = useState(0);
  const [shown, setShown] = useState(false);
  return (
    <div className="rounded-xl border border-line p-4 flex flex-col md:flex-row gap-4 items-center md:items-start">
      <div className="flex flex-col items-center gap-2 shrink-0">
        <CubePlayer setup={`${CROSS_EXAMPLE.scramble} z2`} alg={shown ? CROSS_EXAMPLE.solution : ""} nonce={nonce} size={220} tempo={0.7} />
        {shown ? (
          <button className="btn btn-sm" onClick={() => setNonce((n) => n + 1)}>
            ↺ Replay
          </button>
        ) : (
          <button className="btn btn-sm btn-primary" onClick={() => setShown(true)}>
            ▶ Show the solution
          </button>
        )}
      </div>
      <div className="text-sm text-muted flex flex-col gap-2">
        <div className="font-semibold text-text">Try it: a 5-move cross</div>
        <div>
          Scramble with white on top and green in front, then turn the cube over (<Mono>z2</Mono>): white on the bottom, green still in front.
        </div>
        <div className="font-mono text-text text-xs bg-bg rounded-lg p-2 break-words">{CROSS_EXAMPLE.scramble}</div>
        <div>Before turning anything, find the four white edges and try to plan the cross. Then compare:</div>
        {shown && (
          <div className="fade-in flex flex-col gap-1.5">
            <div>
              <Mono>{CROSS_EXAMPLE.solution}</Mono>
            </div>
            <ul className="list-disc pl-5 flex flex-col gap-1">
              <li>The red edge is already solved. Leave it alone.</li>
              <li>
                <Mono>R2</Mono>: the orange edge is on top, white facing up, right above its spot. A half turn drops it in.
              </li>
              <li>
                <Mono>U' F2</Mono>: bring the green edge above the front and drop it in. That also lifts the blue edge out of the wrong spot it was in…
              </li>
              <li>
                <Mono>U2 B2</Mono>: …so take blue round to the back and drop it in too.
              </li>
            </ul>
            <div>Line up on top, half turn down: that pattern solves a lot of crosses.</div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function F2LLesson() {
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-col gap-3">
        <div>
          The first half of CFOP: a <B>cross on the bottom</B>, then the <B>first two layers</B> (F2L) solved in four pairs. It replaces beginner steps 1–3 and is where most of a CFOP solver's time goes, so it's also where most of the improvement comes from. Learn it <B>intuitively</B>: understand why the moves work instead of memorising them.
        </div>
        <Contents items={SECTIONS} />
      </div>

      <Section id="f2l-why" kicker="The idea" title="Why CFOP solves the first two layers in pairs">
        <p>
          In the beginner method you put in four corners, then four middle-layer edges: eight pieces, each with its own algorithm. In F2L, each corner is joined with the edge that goes next to it into a <B>pair</B>, and the pair goes into its <B>slot</B> in one short move sequence. Four pairs instead of eight pieces, and usually 7–10 moves per pair.
        </p>
        <p>
          CFOP is <B>C</B>ross, <B>F</B>2L, <B>O</B>LL, <B>P</B>LL. If you learned the <Link className="text-accent" to="/learn/last-layer">4-look last layer</Link>, you already have the O and P. A common order is 4LLL first, then this lesson, but either way works.
        </p>
      </Section>

      <Section id="f2l-cross" kicker="Step 1" title="The cross, on the bottom">
        <p>
          From now on, solve the white cross with <B>white on the bottom</B>. It feels awkward for a week or two because you can't see the bottom, but it means you never flip the cube over afterwards, and you can see all the F2L pieces while you solve.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1.5">
          <li>
            <B>It's short.</B> Every cross can be solved in 8 moves or fewer and most take 5–7. If yours takes 12, there was a shorter way.
          </li>
          <li>
            <B>Edges only need to be right relative to each other.</B> If green and red are next to each other correctly on the bottom but not under their centres, one <Mono>D</Mono> turn at the end fixes all of them at once.
          </li>
          <li>
            <B>Use the top as a workspace.</B> Get an edge into the top layer, turn the top to line it up above its spot, and drop it in with a half turn (<Mono>R2</Mono>, <Mono>F2</Mono>…).
          </li>
          <li>
            <B>Watch what you break.</B> Turning a side that holds a finished cross edge takes it out. Either put it back afterwards or choose another route.
          </li>
          <li>
            <B>Plan in inspection.</B> Competitions give you 15 seconds to look before you start. Aim to plan the whole cross without turning: start with two edges, then three, then all four. This is the single best habit to build early.
          </li>
        </ul>
        <CrossExample />
        <TrainCTA to="/trainer/cross" title="Cross trainer">
          Get scrambles whose cross takes exactly the number of moves you choose. Plan it during inspection, then solve it without stopping to check your plan.
        </TrainCTA>
      </Section>

      <Section id="f2l-pairs" kicker="Step 2" title="Pairs and slots">
        <p>
          A <B>slot</B> is a gap between two cross edges: the corner below and the edge above it. There are four: front-right, front-left, back-right and back-left. The pictures here all use the <B>front-right</B> slot, the easiest one to work with; only the corner and edge that belong there are coloured.
        </p>
        <p>
          To find a pair, pick a corner with white on it that's in the top layer. Its two other colours tell you which slot it belongs to (between those two centres) and which edge goes with it (the edge with those same two colours).
        </p>
        <p>
          Then the golden rule: <B>move the top layer freely, but only lift a slot to put something in it.</B> Every insert has the same shape: lift the slot (<Mono>R</Mono>), move the top (<Mono>U</Mono>), put the slot back (<Mono>R'</Mono>). Because <Mono>R'</Mono> undoes <Mono>R</Mono>, the cross and the other slots aren't harmed. That's the whole trick behind F2L.
        </p>
      </Section>

      <Section id="f2l-basic" kicker="Step 3" title="The basic inserts">
        <p>
          Every pair ends with one of a few short inserts. Learn to recognise these and understand what each move does. The key detail is where the corner's <B>white sticker</B> points and where the edge sits: the same two pieces with white facing a different way need a different insert.
        </p>
        <Grid>
          {F2L_BASIC.map((d) => (
            <AlgCard key={d.id} name={d.name} alg={d.alg} pic={<F2LPic alg={d.alg} />} hold={d.text} />
          ))}
        </Grid>
        <p>
          At speed, many people replace <Mono>F</Mono> moves with a cube turn and an <Mono>R</Mono> or <Mono>L</Mono> insert. The F2L trainer shows several solutions for each case; use whatever feels natural for now.
        </p>
        <Quiz title="Which insert?" intro="Pieces of the front-right slot are coloured. Which of the basic inserts solves this pair?" make={insertQuiz} />
      </Section>

      <Section id="f2l-setup" kicker="Step 4" title="Setting up a pair">
        <p>
          Most of the time the pieces aren't ready yet. The aim is always the same: <B>turn it into one of the basic cases</B>, without breaking anything. Three situations come up constantly:
        </p>
        <Grid>
          {F2L_SETUP.map((d) => (
            <AlgCard key={d.id} name={d.name} alg={d.alg} pic={<F2LPic alg={d.alg} />} hold={d.text} />
          ))}
        </Grid>
        <ul className="list-disc pl-5 flex flex-col gap-1.5">
          <li>
            <B>Piece stuck in the wrong slot?</B> Take it out by "inserting" any top piece into that slot (<Mono>R U R'</Mono> or similar), then solve it from the top.
          </li>
          <li>
            <B>Corner on top but edge stuck in its slot (or the other way round)?</B> Use the free piece: turn the top so the free piece is out of the way, lift the slot, put the stuck piece on top, and bring it all back down.
          </li>
          <li>
            <B>Empty slot nearby?</B> You can use it as a parking space, like the back slot in the examples above, as long as you put it back afterwards.
          </li>
        </ul>
      </Section>

      <Section id="f2l-flow" kicker="Step 5" title="Other slots, and keeping the solve flowing">
        <p>
          <B>Other slots:</B> at first, turn the whole cube (<Mono>y</Mono> or <Mono>y'</Mono>) so the slot you're solving is at the front-right. Later, learn the mirror images for the front-left slot (<Mono>L' U' L</Mono> mirrors <Mono>R U R'</Mono>) and how to insert into the back slots without turning the cube. Fewer rotations means fewer pauses.
        </p>
        <p>
          <B>Which pair first?</B> Pick the easiest one: both pieces on top and already close to a basic case. Pieces stuck in slots can wait. They often come free on their own while you solve other pairs.
        </p>
        <p>
          <B>Look-ahead</B> is what separates a 30-second solver from a 15-second one: while your hands insert one pair, your eyes are already finding the next. It only works if you turn <B>slowly enough never to stop</B>. Try solving at half speed without a single pause: it often ends up faster than turning fast and stopping to search.
        </p>
        <Mistakes
          items={[
            <>Rotating the cube to look for pieces. Look first, then turn.</>,
            <>Breaking the cross by turning a side that holds a finished pair or cross edge and not putting it back.</>,
            <>Inserting the corner and edge separately (old beginner habits). Pair them on top, then insert once.</>,
            <>Learning F2L algorithms before the intuition. Algorithms are for later, for speeding up cases you already understand.</>,
          ]}
        />
      </Section>

      <Section id="f2l-practice" kicker="Practice" title="Train it">
        <p>
          Solve a few hundred F2Ls intuitively before reaching for algorithms. Then the F2L case trainer has all 41 cases for one slot, each with short solutions you can compare against your own. Most of them are the ideas above, combined.
        </p>
        <TrainCTA to="/trainer/f2l" title="F2L cases">
          All 41 cases for the front-right slot with short solutions. Pick a group and train it from real scrambles.
        </TrainCTA>
        <TrainCTA to="/trainer/f2l-solver" title="Advanced F2L">
          Any situation: pieces stuck in slots, free slots, restricted moves. Shows the best solutions so you can learn new tricks.
        </TrainCTA>
        <p>
          Then: <Link className="text-accent" to="/learn/oll-pll">Full OLL &amp; PLL</Link>, to finish the last layer in two looks instead of four.
        </p>
      </Section>
    </div>
  );
}
