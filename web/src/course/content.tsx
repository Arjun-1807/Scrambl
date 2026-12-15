/**
 * The course: units of short lessons. Text is kept to one idea per step.
 * Choice steps list the correct option FIRST; the player shuffles them.
 */
import { invertAlg } from "../cube/cube";
import { ALGS } from "../learn/beginner";
import { CP_CASES, CROSS_EXAMPLE, EO_CASES, EP_CASES, F2L_BASIC, F2L_SETUP, OCLL_CASES } from "../learn/lessons/data";
import { caseOf, edgeFlipState, heldCase, hideCorners } from "../learn/lessons/analysis";
import { B, Mono } from "../learn/lessons/ui";
import { shuffle } from "../learn/lessons/Quiz";
import { PLL } from "../data/pll";
import { OLL } from "../data/oll";
import type { Lesson, Step, Unit, Visual } from "./types";

// ------------------------------------------------------------ helpers

const learn = (title: string, body: React.ReactNode, visual?: Visual): Step => ({ t: "learn", title, body, visual });
const choice = (q: React.ReactNode, opts: string[], why?: React.ReactNode, visual?: Visual, mono = false): Step => ({ t: "choice", q, opts, why, visual, mono });
const iso = (setup = "", show?: string[]): Visual => ({ kind: "iso", setup, show });
const cube = (title: string, body: React.ReactNode, extra: Partial<Extract<Step, { t: "cube" }>> = {}): Step => ({ t: "cube", title, body, ...extra });

interface Case {
  name: string;
  alg: string;
  note?: React.ReactNode;
}

const llVisual = (c: Case, kind: "pll" | "oll"): Visual =>
  kind === "pll" ? { kind: "case", state: heldCase(c.alg), alg: c.alg, arrows: true } : { kind: "case", state: caseOf(c.alg), alg: c.alg, mode: "oll" };

/** One learn step per case: the picture, its algorithm and a note. */
const teach = (cases: Case[], kind: "pll" | "oll"): Step[] =>
  cases.map((c) =>
    learn(
      c.name,
      <>
        <div className="font-mono text-[15px] text-text mb-2">{c.alg}</div>
        {c.note}
      </>,
      llVisual(c, kind),
    ),
  );

/**
 * Recognition questions: a case picture, pick its name (or its algorithm).
 * Each case in `cases` is asked once, plus `extra` random repeats; wrong options come from `pool`.
 */
function recognise(cases: Case[], pool: Case[], kind: "pll" | "oll", by: "name" | "alg", extra = 0): Step[] {
  const asked = [...shuffle(cases), ...shuffle(cases).slice(0, extra)];
  return asked.map((c) => {
    const key = (x: Case) => (by === "name" ? x.name : x.alg);
    const others = shuffle(pool.filter((x) => key(x) !== key(c))).slice(0, 3).map(key);
    return choice(
      by === "name" ? "Which case is this?" : "Which algorithm solves this?",
      [key(c), ...others],
      by === "name" ? (
        <>
          This is <B>{c.name}</B>: <span className="font-mono">{c.alg}</span>
        </>
      ) : (
        <>{c.name}</>
      ),
      { kind: "ll", state: kind === "pll" ? heldCase(c.alg) : caseOf(c.alg), mode: kind === "oll" ? "oll" : "full", arrows: kind === "pll" },
      by === "alg",
    );
  });
}

const sample = <T,>(a: T[], n: number) => shuffle(a).slice(0, n);

// ------------------------------------------------------------ unit 1: basics

const basics: Unit = {
  id: "basics",
  title: "Basics",
  blurb: "The pieces, the colours and how to read moves.",
  reference: { to: "/learn/notation", label: "Notation reference" },
  lessons: [
    {
      id: "b-meet",
      title: "Meet the cube",
      steps: () => [
        learn(
          "Six faces, six colours",
          <>
            The centre of each face never moves relative to the others. So the <B>centre colour is the colour of that face</B>: the white centre means this is the white face, however mixed up the rest is.
          </>,
          { kind: "move", alg: "y y y y" },
        ),
        learn(
          "Opposite colours",
          <>
            On a standard cube, <B>white is opposite yellow</B>, <B>green is opposite blue</B> and <B>red is opposite orange</B>. Hold it with white on top and green in front: red is on the right.
          </>,
          { kind: "opposites" },
        ),
        choice("Which colour is opposite white?", ["Yellow", "Green", "Red", "Blue"], "White and yellow are always opposite.", iso()),
        choice("Which colour is opposite green?", ["Blue", "Red", "Yellow", "Orange"], "Green and blue are opposite; so are red and orange.", iso()),
        learn("Centres", <>Six pieces with one sticker each. They only spin in place, so they set the colour of each face.</>, { kind: "pieces", which: "centres" }),
        learn("Edges", <>Twelve pieces with <B>two</B> stickers, between two centres.</>, { kind: "pieces", which: "edges" }),
        learn("Corners", <>Eight pieces with <B>three</B> stickers, where three faces meet.</>, { kind: "pieces", which: "corners" }),
        choice("How many stickers does an edge piece have?", ["2", "1", "3", "4"], "Edges sit between two faces, so they have two stickers.", iso("", ["UF"])),
        choice("How many corner pieces are there?", ["8", "4", "6", "12"], "Four on top and four on the bottom.", { kind: "pieces", which: "corners" }),
        choice("Could a piece have both a red and an orange sticker?", ["No, they are opposite colours", "Yes, an edge", "Yes, a corner"], "Opposite colours never meet on one piece.", iso("", ["UR", "UFR", "FR"])),
        learn(
          "What solving means",
          <>
            You solve <B>pieces</B>, not stickers. An edge is solved when both its stickers match the centres next to them. That's why the methods in this course always ask you to check every colour of a piece.
          </>,
          iso("", ["centres", "UF"]),
        ),
      ],
    },
    {
      id: "b-turns",
      title: "Turning a face",
      steps: () => [
        learn(
          "A letter for each face",
          <>
            <B>U</B>p, <B>D</B>own, <B>R</B>ight, <B>L</B>eft, <B>F</B>ront, <B>B</B>ack. Hold the cube with white on top and green in front and keep it that way while you follow moves.
          </>,
          { kind: "faces" },
        ),
        learn(
          "A letter means a clockwise quarter turn",
          <>
            Clockwise <B>as if you were looking straight at that face</B>. This is <Mono>R</Mono>: the right face turns away from you, up and over the top.
          </>,
          { kind: "move", alg: "R" },
        ),
        choice("Which move is this?", ["U", "R", "F", "D"], "The top face turned clockwise, seen from above: U.", { kind: "move", alg: "U" }),
        choice("Which move is this?", ["F", "R", "U", "B"], "The front face turned clockwise, like a steering wheel to the right: F.", { kind: "move", alg: "F" }),
        learn(
          "Left and right turn opposite ways",
          <>
            <Mono>L</Mono> is clockwise when you look at the <B>left</B> face, so it pulls the front <B>down</B>, the opposite of R. The same goes for D compared with U.
          </>,
          { kind: "move", alg: "L" },
        ),
        choice("Which move is this?", ["L", "R", "F", "D"], "The left face, clockwise as seen from the left: the front goes down.", { kind: "move", alg: "L" }),
        choice("Which move is this?", ["D", "U", "B", "L"], "The bottom face, clockwise as seen from underneath.", { kind: "move", alg: "D" }),
        cube("Try it", <>Do <Mono>R</Mono> four times. Four quarter turns bring the face back where it started.</>, { done: "Back to the start", visual: { kind: "move", alg: "R R R R" } }),
      ],
    },
    {
      id: "b-prime",
      title: "Primes and doubles",
      steps: () => [
        learn("Prime: turn it backwards", <>An apostrophe means <B>anticlockwise</B>. Say it "R prime". <Mono>R'</Mono> undoes <Mono>R</Mono>.</>, { kind: "move", alg: "R'" }),
        learn("2: a half turn", <><Mono>U2</Mono> turns the face twice. Either direction gives the same result.</>, { kind: "move", alg: "U2" }),
        choice("Which move is this?", ["R'", "R", "R2", "L"], "Right face, anticlockwise: the front comes down, so R'.", { kind: "move", alg: "R'" }),
        choice("Which move is this?", ["U'", "U", "U2", "D"], "Top face anticlockwise from above: the front goes to the right.", { kind: "move", alg: "U'" }),
        choice("Which move is this?", ["F2", "F", "F'", "B2"], "Two quarter turns of the front: F2.", { kind: "move", alg: "F2" }),
        choice("Which move is this?", ["L'", "L", "R'", "R"], "Left face anticlockwise: the front goes up.", { kind: "move", alg: "L'" }),
        choice("Which move undoes U'?", ["U", "U'", "U2", "D"], "Turn it the other way: U.", { kind: "move", alg: "U'" }),
      ],
    },
    {
      id: "b-algs",
      title: "Reading an algorithm",
      steps: () => [
        learn(
          "A sequence, left to right",
          <>
            An <B>algorithm</B> is a list of moves you do in order. The one you'll use most is <Mono>R U R' U'</Mono>: right up, top left, right down, top back.
          </>,
          { kind: "move", alg: "R U R' U'" },
        ),
        cube("Your first algorithm", <>Do <Mono>R U R' U'</Mono> six times in a row. The cube comes back solved: a good way to check you did it right.</>, { done: "It came back solved", visual: { kind: "move", alg: "R U R' U' R U R' U' R U R' U' R U R' U' R U R' U' R U R' U'" } }),
        choice("Which moves undo R U?", ["U' R'", "R' U'", "U R", "R U'"], "Undo the last move first: U' takes back the U, then R' takes back the R.", { kind: "move", alg: "R U" }, true),
        learn("The left-hand mirror", <><Mono>L' U' L U</Mono> is the same sequence led by the left hand.</>, { kind: "move", alg: "L' U' L U" }),
        choice("Which algorithm is this?", ["L' U' L U", "R U R' U'", "L U L' U'", "R' U' R U"], "Left face up first (L'), then the top to the right (U').", { kind: "move", alg: "L' U' L U" }, true),
        learn("Turning the whole cube", <><Mono>x</Mono>, <Mono>y</Mono> and <Mono>z</Mono> turn the whole cube. <Mono>y</Mono> turns it like U, so a new side faces you.</>, { kind: "move", alg: "y" }),
        choice("Which is this?", ["y (whole cube)", "U", "x (whole cube)", "z (whole cube)"], "Everything turned the way U turns: y.", { kind: "move", alg: "y" }),
      ],
    },
  ],
  test: () => [
    choice("Which colour is opposite red?", ["Orange", "Yellow", "Green", "Blue"]),
    choice("Which move is this?", ["R'", "R", "L", "L'"], undefined, { kind: "move", alg: "R'" }),
    choice("Which move is this?", ["F", "F'", "B", "U"], undefined, { kind: "move", alg: "F" }),
    choice("Which moves undo R U?", ["U' R'", "R' U'", "U R", "R U'"], undefined, undefined, true),
    choice("How many stickers does a corner have?", ["3", "2", "4", "1"]),
  ],
};

// ------------------------------------------------------------ unit 2: beginner method

// beginner cases as still pictures: white on the bottom, then the moves that the step's algorithm undoes
const MID = `z2 ${invertAlg(ALGS.secondRight)}`;
const YE = `z2 ${invertAlg(`${ALGS.yellowEdges} U`)}`; // the matching pair at back and right
const PC = `z2 ${invertAlg(ALGS.corners)}`;

const beginner: Unit = {
  id: "beginner",
  title: "Your first solve",
  blurb: "The layer-by-layer beginner method: 7 steps, a handful of short algorithms.",
  reference: { to: "/learn/beginner", label: "Beginner method reference" },
  lessons: [
    {
      id: "bg-cross",
      title: "1. The white cross",
      steps: () => [
        learn(
          "The goal",
          <>
            Hold white on top. Place the four <B>white edges</B> around the white centre, each one also matching the centre on its side. Corners don't matter yet.
          </>,
          { kind: "cross" },
        ),
        learn(
          "White facing down in the bottom layer",
          <>
            Turn the bottom until the edge sits <B>under the centre of its other colour</B>, then turn that face twice. It lands on top, in the right place.
          </>,
          { kind: "move", setup: "F2", alg: "F2" },
        ),
        learn(
          "Arrived flipped?",
          <>
            If the white sticker faces outwards, hold that edge in front and do <Mono>F' U L' U'</Mono>. It flips it without disturbing the rest of the cross.
          </>,
          { kind: "move", setup: invertAlg("F' U L' U'"), alg: "F' U L' U'" },
        ),
        learn(
          "Stuck in the middle or in the wrong spot",
          <>
            In the middle layer: turn that side so the edge drops to the bottom, turn the bottom once, turn the side back. On top in the wrong spot: turn its face twice to send it down. Then use the first rule.
          </>,
          iso("R'", ["cross"]),
        ),
        choice(
          "The white–red edge is in the bottom layer, white facing down, under the green centre. What do you do first?",
          ["Turn the bottom until it is under the red centre", "Turn the front face twice", "Turn the top layer"],
          "It has to be under its own colour first, then the face turns twice to bring it up.",
        ),
        choice("When is a cross edge solved?", ["White on top and its other colour matching the side centre", "When the white sticker is on top", "When it touches the white centre"], "Always check both colours.", { kind: "cross" }),
        cube("Your turn", <>Scramble your cube and make the white cross. Take your time: there's no timer here.</>, { done: "I made the cross", visual: { kind: "cross" }, link: { to: "/learn/practice?step=1", label: "Practise this step with hints" } }),
      ],
    },
    {
      id: "bg-corners",
      title: "2. First layer corners",
      steps: () => [
        learn(
          "Flip it over",
          <>
            Turn the cube so the <B>white cross is on the bottom</B>. Find a top-layer corner with white on it: its other two colours tell you which two centres it goes between.
          </>,
          { kind: "move", alg: "z2" },
        ),
        learn(
          "Repeat the 4 moves",
          <>
            Turn the top so the corner sits just above its spot, hold that spot at the <B>front-right</B>, and repeat <Mono>R U R' U'</Mono> until the corner drops in with white on the bottom: 1, 3 or 5 times.
          </>,
          { kind: "ll3d", alg: "R U R' U' R U R' U' R U R' U'" },
        ),
        choice("Where should the corner's target spot be while you repeat R U R' U'?", ["Front-right, bottom layer", "Back-left, bottom layer", "Front-left, top layer"], "Always the front-right: that's where R U R' U' works."),
        choice("How many times might you need R U R' U' for one corner?", ["1, 3 or 5", "Always 6", "Exactly 2"], "It depends on which way the white sticker faces."),
        choice("A white corner is in the bottom layer but in the wrong spot. What now?", ["Hold it at front-right and do R U R' U' once to lift it out", "Turn the whole cube over", "Leave it for later"], "Once it is on top, insert it normally."),
        cube("Your turn", <>Finish the whole white face, with the colours around it matching the centres.</>, { done: "White layer done", visual: iso("z2", ["D-layer"]), link: { to: "/learn/practice?step=2", label: "Practise this step with hints" } }),
      ],
    },
    {
      id: "bg-middle",
      title: "3. The middle layer",
      steps: () => [
        learn(
          "Find an edge with no yellow",
          <>
            Keep white on the bottom. Find a top-layer edge with <B>no yellow</B> on it. Turn the top until its front colour matches the centre below it.
          </>,
          iso(MID, ["D-layer", "E-layer", "UF"]),
        ),
        learn(
          "It goes to the right",
          <>
            If its top colour matches the <B>right</B> centre: <Mono>U R U R' U'</Mono>, then turn the cube <Mono>y</Mono> and do <Mono>L' U' L U</Mono>.
          </>,
          { kind: "ll3d", alg: ALGS.secondRight },
        ),
        learn("It goes to the left", <>The mirror: <Mono>U' L' U' L U</Mono>, turn the cube <Mono>y'</Mono>, then <Mono>R U R' U'</Mono>.</>, { kind: "ll3d", alg: ALGS.secondLeft }),
        choice("Which edges belong in the middle layer?", ["Edges with no yellow", "Edges with yellow", "Edges with white"], "Yellow edges belong on top; white ones are already in the cross.", iso(MID)),
        choice("The edge's front matches the centre below, and its top colour matches the right centre. Which way?", ["Edge goes right", "Edge goes left"], "Its top colour shows where it goes.", iso(MID, ["D-layer", "E-layer", "UF"])),
        choice("An edge is stuck in the middle layer the wrong way round. What do you do?", ["Hold it at front-right and insert any top edge there to push it out", "Turn the bottom", "Start again"]),
        cube("Your turn", <>Solve the four middle edges. The first two layers are then done.</>, { done: "Two layers done", visual: iso("z2", ["D-layer", "E-layer"]), link: { to: "/learn/practice?step=3", label: "Practise this step with hints" } }),
      ],
    },
    {
      id: "bg-ycross",
      title: "4. The yellow cross",
      steps: () => [
        learn("Look at the edges only", <>Ignore the corners. On top you'll see a dot, an L, a line or already a cross.</>, { kind: "ll", state: hideCorners(edgeFlipState([0, 1])), mode: "oll" }),
        learn("Line", <>Hold it left to right and do <Mono>F R U R' U' F'</Mono>: front, the 4 moves, front back.</>, { kind: "ll", state: hideCorners(edgeFlipState([1, 3])), mode: "oll" }),
        learn("L shape", <>Hold it pointing to the <B>back and left</B>; the same moves give you a line (or straight to the cross with the faster alg later).</>, { kind: "ll", state: hideCorners(edgeFlipState([0, 1])), mode: "oll" }),
        learn("Dot", <>Do the moves once from any side to get an L.</>, { kind: "ll", state: hideCorners(edgeFlipState([0, 1, 2, 3])), mode: "oll" }),
        ...shuffle(EO_CASES.map((c) => c)).map((c) =>
          choice("What shape is on top?", [c.name, ...EO_CASES.filter((x) => x.id !== c.id).map((x) => x.name), "Cross"].slice(0, 4), c.hold, { kind: "ll", state: hideCorners(edgeFlipState([...c.flipped])), mode: "oll" }),
        ),
        choice("Where should the L point before you do the moves?", ["Back and left", "Front and right", "It doesn't matter"], "Back and left, then F R U R' U' F'.", { kind: "ll", state: hideCorners(edgeFlipState([1, 2])), mode: "oll" }),
        cube("Your turn", <>Make the yellow cross.</>, { done: "Yellow cross done", visual: { kind: "ll", state: hideCorners(edgeFlipState([])), mode: "oll" } }),
      ],
    },
    {
      id: "bg-yedges",
      title: "5. Match the yellow edges",
      steps: () => [
        learn("Two edges match", <>Turn the top until <B>two</B> cross edges match their side centres. If all four match, skip this step.</>, iso(`${YE} y`, ["D-layer", "E-layer", "UR", "UF", "UL", "UB"])),
        learn("Next to each other", <>Hold the matching pair at the <B>back and right</B> and do <Mono>R U R' U R U2 R'</Mono>, then line the top up.</>, { kind: "ll3d", alg: ALGS.yellowEdges }),
        learn("Opposite each other", <>Do the moves once from any side, then look again: now two next to each other match.</>),
        choice("The two matching edges are next to each other. Where do you hold them?", ["Back and right", "Front and left", "Front and right"], "Back and right, then R U R' U R U2 R'."),
        choice("The matching edges are opposite each other. What now?", ["Do the algorithm once from any side, then look again", "Turn the cube over", "Nothing, it's solved"]),
        cube("Your turn", <>Match all four yellow edges.</>, { done: "Edges matched", visual: iso("z2", ["D-layer", "E-layer", "UR", "UF", "UL", "UB"]) }),
      ],
    },
    {
      id: "bg-pcorners",
      title: "6. Corners into place",
      steps: () => [
        learn("In place, maybe twisted", <>A corner is in place when it sits between its three colours, even if it's twisted. Find one that's in place.</>, iso(PC)),
        learn("Cycle the other three", <>Hold the correct corner at the <B>front-right</B> and do <Mono>U R U' L' U R' U' L</Mono>. Repeat until all four are in place.</>, { kind: "ll3d", alg: ALGS.corners }),
        learn("None in place?", <>Do the moves once from any side, then one will be.</>),
        choice("Where do you hold the corner that's already in place?", ["Front-right", "Back-left", "Front-left"], "Front-right, then U R U' L' U R' U' L.", iso(PC)),
        choice("Does a corner need to be twisted correctly to count as 'in place'?", ["No, only its position matters here", "Yes, all colours must match"]),
        cube("Your turn", <>Put all four yellow corners in their spots.</>, { done: "Corners in place", visual: iso("z2") }),
      ],
    },
    {
      id: "bg-twist",
      title: "7. Twist the last corners",
      steps: () => [
        learn("Yellow on the bottom", <>Turn the cube over so <B>yellow is on the bottom</B>. Look at the bottom front-right corner.</>, { kind: "move", setup: "z2", alg: "z2" }),
        learn("Repeat the 4 moves", <>Repeat <Mono>R U R' U'</Mono> until that corner shows yellow on the bottom: 2 or 4 times.</>, { kind: "move", setup: invertAlg("R U R' U' R U R' U'"), alg: "R U R' U' R U R' U'" }),
        learn("Only turn the bottom", <>Turn <B>only the bottom layer</B> to bring the next twisted corner to the front-right and repeat. The rest of the cube looks scrambled while you work: that's normal, and it fixes itself at the end.</>, { kind: "move", alg: "D" }),
        choice("You've fixed one corner. How do you get to the next twisted one?", ["Turn only the bottom layer", "Turn the whole cube", "Turn the top layer"], "Rotating the whole cube is the classic mistake."),
        choice("Halfway through, the middle layers look scrambled. What's wrong?", ["Nothing: keep going, it fixes itself", "You made a mistake, start again"]),
        cube("Solve it!", <>Finish the cube. If it all lines up: congratulations, you've solved a Rubik's Cube.</>, { done: "Solved!", visual: { kind: "move", alg: "y y y y" } }),
      ],
    },
    {
      id: "bg-full",
      title: "A full solve on your own",
      steps: () => [
        learn("All 7 steps", <>Cross, corners, middle layer, yellow cross, yellow edges, place corners, twist corners. Try one full solve without looking anything up.</>, iso()),
        cube("Solve from a scramble", <>Use the guided solve if you get stuck: it shows the next move for your exact cube.</>, { done: "I solved it", link: { to: "/learn/solve", label: "Open the guided solve" } }),
        cube("Time it", <>Now time a solve on the timer page. Under 3 minutes is a great start. Each timer solve also counts for your daily streak.</>, { done: "Timed one", link: { to: "/", label: "Open the timer" } }),
      ],
    },
  ],
  test: () => [
    choice("Which edges belong in the middle layer?", ["Edges with no yellow", "Edges with yellow", "Edges with white"]),
    choice("What shape is on top?", ["L shape", "Line", "Dot", "Cross"], undefined, { kind: "ll", state: hideCorners(edgeFlipState([0, 1])), mode: "oll" }),
    choice("Last step: how do you move to the next twisted corner?", ["Turn only the bottom layer", "Turn the whole cube", "Turn the top layer"]),
    choice("First layer corners: where do you hold the target spot?", ["Front-right", "Back-left", "Front-left"]),
  ],
};

// ------------------------------------------------------------ unit 3: 4-look last layer

const OCLL: Case[] = OCLL_CASES.map((c) => ({ name: c.name, alg: c.alg, note: <>{c.hold} {c.note}</> }));
const CP: Case[] = CP_CASES.map((c) => ({ name: c.name, alg: c.alg, note: c.hold }));
const EP: Case[] = EP_CASES.map((c) => ({ name: c.name, alg: c.alg, note: <>{c.hold} {c.note}</> }));

const lastLayer: Unit = {
  id: "4lll",
  title: "4-look last layer",
  blurb: "Swap the slow end of the beginner method for 4 short looks and about 16 algorithms.",
  reference: { to: "/learn/last-layer", label: "4-look last layer reference" },
  lessons: [
    {
      id: "l-eo",
      title: "Yellow edges up",
      steps: () => [
        learn("The plan", <>Four looks: <B>edges up</B>, <B>corners up</B> (the top is now one colour), <B>corners into place</B>, <B>edges into place</B>.</>, { kind: "ll", state: caseOf(`${OCLL[0].alg} F R U R' U' F'`), mode: "oll" }),
        ...EO_CASES.map((c) => learn(c.name, <><div className="font-mono text-[15px] text-text mb-2">{c.alg}</div>{c.hold}</>, { kind: "case", state: hideCorners(edgeFlipState([...c.flipped])), alg: c.alg, mode: "oll" })),
        ...shuffle(EO_CASES.map((c) => c)).map((c) =>
          choice("Which algorithm makes the cross from here?", [c.alg, ...EO_CASES.filter((x) => x.id !== c.id).map((x) => x.alg)], c.hold, { kind: "ll", state: hideCorners(edgeFlipState([...c.flipped])), mode: "oll" }, true),
        ),
        cube("Drill it", <>Scramble, solve the first two layers, then make the cross with the right algorithm for the shape.</>, { done: "Done" }),
      ],
    },
    {
      id: "l-sune",
      title: "Sune and Antisune",
      steps: () => [
        learn("Corners up", <>With the yellow cross done, there are 7 ways the corners can look. Start with the two most common: <B>Sune</B> and <B>Antisune</B>, each with exactly one corner already up.</>, { kind: "ll", state: caseOf(OCLL[0].alg), mode: "oll" }),
        ...teach(OCLL.slice(0, 2), "oll"),
        ...recognise(OCLL.slice(0, 2), OCLL, "oll", "name", 2),
        cube("Drill it", <>Do Sune and Antisune five times each, slowly and smoothly.</>, { done: "Done", link: { to: "/trainer/oll?preset=2-look%20OLL", label: "Drill in the trainer" } }),
      ],
    },
    {
      id: "l-ocll",
      title: "The other five",
      steps: () => [
        learn("No corner up, or two", <>The other five cases have either no corners up (H, Pi) or two (U, T, L). Their nicknames help you spot them.</>, { kind: "ll", state: caseOf(OCLL[2].alg), mode: "oll" }),
        ...teach(OCLL.slice(2), "oll"),
        ...recognise(OCLL.slice(2), OCLL, "oll", "name", 2),
        cube("Drill it", <>Run through all seven corner cases in the trainer.</>, { done: "Done", link: { to: "/trainer/oll?preset=2-look%20OLL", label: "2-look OLL in the trainer" } }),
      ],
    },
    {
      id: "l-cp",
      title: "Corners into place",
      steps: () => [
        learn("Headlights", <>Look at each side of the top layer. Two matching corner stickers on one side are <B>headlights</B>: those two corners are already correct relative to each other.</>, { kind: "ll", state: heldCase(CP[0].alg), arrows: true }),
        ...teach(CP, "pll"),
        ...recognise(CP, CP, "pll", "name", 1),
        cube("Drill it", <>Practise spotting headlights and doing T or Y perm.</>, { done: "Done", link: { to: "/trainer/pll?preset=2-look%20PLL", label: "2-look PLL in the trainer" } }),
      ],
    },
    {
      id: "l-ep",
      title: "Edges into place",
      steps: () => [
        learn("The last look", <>Corners are done; now cycle or swap the edges. There are four cases.</>, { kind: "ll", state: heldCase(EP[0].alg), arrows: true }),
        ...teach(EP, "pll"),
        ...recognise(EP, EP, "pll", "name", 2),
        cube("Drill it", <>Do a few full solves with all four looks.</>, { done: "Done", link: { to: "/trainer/pll?preset=2-look%20PLL", label: "2-look PLL in the trainer" } }),
      ],
    },
  ],
  test: () => [...recognise(sample(OCLL, 2), OCLL, "oll", "name"), ...recognise(sample(EP, 2), EP, "pll", "name"), ...recognise(sample(CP, 1), CP, "pll", "name")],
};

// ------------------------------------------------------------ unit 4: cross & F2L

const F2L_ALL = [...F2L_BASIC, ...F2L_SETUP];
const f2l: Unit = {
  id: "f2l",
  title: "Cross and F2L",
  blurb: "Cross on the bottom, then corner and edge together as pairs.",
  reference: { to: "/learn/f2l", label: "Cross & F2L reference" },
  lessons: [
    {
      id: "f-cross",
      title: "Cross on the bottom",
      steps: () => [
        learn("Why the bottom", <>Solve the cross on the <B>bottom</B> so you can see the next pieces while you work. Plan it during the 15 seconds of inspection.</>, iso("z2", ["centres", "DR", "DF", "DL", "DB"])),
        learn(
          "An example",
          <>
            Scramble: <span className="font-mono text-xs break-words">{CROSS_EXAMPLE.scramble}</span>, then turn the cube over. Five moves solve the cross: <Mono>{CROSS_EXAMPLE.solution}</Mono>.
          </>,
          { kind: "move", setup: `${CROSS_EXAMPLE.scramble} z2`, alg: CROSS_EXAMPLE.solution },
        ),
        choice("Why solve the cross on the bottom?", ["You can see the F2L pieces while you solve", "It's fewer moves", "The rules require it"]),
        choice("How many moves does an optimal cross take at most?", ["8", "5", "12", "20"], "Every cross can be solved in 8 moves or fewer; most need 5 to 7."),
        cube("Plan a cross", <>Use the cross trainer: plan the whole cross before you turn, then check against the best solutions.</>, { done: "Done", link: { to: "/trainer/cross", label: "Open the cross trainer" } }),
      ],
    },
    {
      id: "f-pairs",
      title: "Pairs",
      steps: () => [
        learn("Corner and edge together", <>Each of the four slots takes a <B>white corner</B> and the <B>middle edge</B> above it. F2L joins them in the top layer and puts them in together.</>, { kind: "f2l", alg: F2L_BASIC[0].alg }),
        ...F2L_BASIC.slice(0, 3).map((c) => learn(c.name, <><div className="font-mono text-[15px] text-text mb-2">{c.alg}</div>{c.text}</>, { kind: "f2l", alg: c.alg })),
        ...shuffle(F2L_BASIC.slice(0, 3)).map((c) => choice("Which moves solve this pair?", [c.alg, ...F2L_BASIC.filter((x) => x.id !== c.id).slice(0, 3).map((x) => x.alg)], c.name, { kind: "f2l", alg: c.alg }, true)),
        cube("Try it", <>Set up a split pair on your cube (do the moves backwards from solved) and solve it.</>, { done: "Done" }),
      ],
    },
    {
      id: "f-basic",
      title: "Edge next to the corner",
      steps: () => [
        ...F2L_BASIC.slice(3).map((c) => learn(c.name, <><div className="font-mono text-[15px] text-text mb-2">{c.alg}</div>{c.text}</>, { kind: "f2l", alg: c.alg })),
        ...shuffle(F2L_BASIC).map((c) => choice("Which moves solve this pair?", [c.alg, ...sample(F2L_BASIC.filter((x) => x.id !== c.id), 3).map((x) => x.alg)], c.name, { kind: "f2l", alg: c.alg }, true)),
      ],
    },
    {
      id: "f-setup",
      title: "Setting up harder pairs",
      steps: () => [
        learn("Turn it into an easy case", <>Most harder cases need a few moves to make one of the basic cases, then the basic insert.</>, { kind: "f2l", alg: F2L_SETUP[0].alg }),
        ...F2L_SETUP.map((c) => learn(c.name, <><div className="font-mono text-[15px] text-text mb-2">{c.alg}</div>{c.text}</>, { kind: "f2l", alg: c.alg })),
        ...shuffle(F2L_ALL).slice(0, 4).map((c) => choice("Which moves solve this pair?", [c.alg, ...sample(F2L_ALL.filter((x) => x.id !== c.id), 3).map((x) => x.alg)], c.name, { kind: "f2l", alg: c.alg }, true)),
        cube("Drill it", <>Use the F2L trainer for every case, one group at a time.</>, { done: "Done", link: { to: "/trainer/f2l", label: "Open the F2L trainer" } }),
      ],
    },
  ],
  test: () => sample(F2L_ALL, 4).map((c) => choice("Which moves solve this pair?", [c.alg, ...sample(F2L_ALL.filter((x) => x.id !== c.id), 3).map((x) => x.alg)], undefined, { kind: "f2l", alg: c.alg }, true)),
};

// ------------------------------------------------------------ unit 5 & 6: full PLL and OLL (built from the case data)

const PLL_CASES: (Case & { id: string })[] = PLL.map((c) => ({ id: c.id, name: `${c.name} perm`, alg: c.algs[0] }));
const pllBy = (ids: string[]) => ids.map((id) => PLL_CASES.find((c) => c.id === id)!);

function setLesson(id: string, title: string, intro: React.ReactNode, cases: Case[], pool: Case[], kind: "pll" | "oll", trainer: string): Lesson {
  return {
    id,
    title,
    steps: () => [learn(title, intro, { kind: "ll", state: kind === "pll" ? heldCase(cases[0].alg) : caseOf(cases[0].alg), mode: kind === "oll" ? "oll" : "full", arrows: kind === "pll" }), ...teach(cases, kind), ...recognise(cases, pool, kind, kind === "pll" ? "name" : "alg", Math.ceil(cases.length / 2)), cube("Drill them", <>Learn these in the trainer: select them, then train until they feel automatic.</>, { done: "Done", link: { to: trainer, label: "Open the trainer" } })],
  };
}

const PLL_GROUPS: [string, string, React.ReactNode, string[]][] = [
  ["p-edges", "Edges only", <>Corners already solved: only the edges move. You know these from 4-look.</>, ["Ua", "Ub", "H", "Z"]],
  ["p-adj1", "T, J and F", <>One corner swap next to each other, plus edges. Look for <B>headlights</B> and a <B>bar</B>.</>, ["T", "Ja", "Jb", "F"]],
  ["p-adj2", "A and R perms", <>More adjacent corner swaps. A perms keep all edges; R perms have a long bar on one side.</>, ["Aa", "Ab", "Ra", "Rb"]],
  ["p-diag", "Diagonal swaps", <>Two corners swap <B>across</B> the top: no headlights anywhere.</>, ["Y", "V", "Na", "Nb", "E"]],
  ["p-g", "G perms", <>Three corners and three edges cycle. Spot the 1×2 block and where the headlights are.</>, ["Ga", "Gb", "Gc", "Gd"]],
];

const pll: Unit = {
  id: "pll",
  title: "Full PLL",
  blurb: "All 21 ways to finish the cube in one look.",
  reference: { to: "/learn/oll-pll", label: "OLL & PLL reference" },
  lessons: PLL_GROUPS.map(([id, title, intro, ids]) => setLesson(id, title, intro, pllBy(ids), PLL_CASES, "pll", "/trainer/pll")),
  test: () => recognise(sample(PLL_CASES, 5), PLL_CASES, "pll", "name"),
};

const OLL_CASES = OLL.map((c) => ({ name: c.name, alg: c.algs[0], group: c.group }));
const OLL_LESSONS: [string, string, React.ReactNode, string[]][] = [
  ["o-cross", "Cross already done", <>The edges are up: these are the 7 corner cases from 4-look, plus the 2 where only the edges are left.</>, ["Cross (OCLL)", "Corners oriented"]],
  ["o-line", "Lines, T and C", <>A line of yellow edges through the middle.</>, ["Line", "T shape", "C shape"]],
  ["o-smallL", "Small L shapes", <>An L of yellow edges in one corner.</>, ["Small L"]],
  ["o-pw", "P and W shapes", <>A 2×3 block (P) or a staircase (W).</>, ["P shape", "W shape"]],
  ["o-fish", "Fish and knight moves", <>Diagonal shapes: a fish, or an L like a chess knight's jump.</>, ["Fish", "Knight move"]],
  ["o-light", "Squares and lightning", <>A 2×2 square or a zig-zag.</>, ["Square", "Small lightning", "Big lightning"]],
  ["o-awk", "Awkward shapes", <>Four cases with no tidy shape: learn them by their side patterns.</>, ["Awkward"]],
  ["o-dot", "Dots", <>No yellow edges up. Learn these last: they're the rarest and the longest.</>, ["Dot"]],
];

const oll: Unit = {
  id: "oll",
  title: "Full OLL",
  blurb: "All 57 ways to make the top one colour in one look.",
  reference: { to: "/learn/oll-pll", label: "OLL & PLL reference" },
  lessons: OLL_LESSONS.map(([id, title, intro, groups]) => setLesson(id, title, intro, OLL_CASES.filter((c) => groups.includes(c.group)), OLL_CASES, "oll", "/trainer/oll")),
  test: () => recognise(sample(OLL_CASES, 5), OLL_CASES, "oll", "alg"),
};

// ------------------------------------------------------------ unit 7: beyond

const advanced: Unit = {
  id: "advanced",
  title: "Getting faster",
  blurb: "Look-ahead, efficient F2L, and what comes after CFOP.",
  lessons: [
    {
      id: "a-look",
      title: "Look-ahead",
      steps: () => [
        learn("Never stop turning", <>Most time is lost in pauses, not slow turning. Turn <B>slowly enough that you never stop</B>, and use that time to find the next pair.</>, { kind: "f2l", alg: F2L_BASIC[0].alg }),
        learn("Track the next pair", <>While you insert one pair, your eyes are already looking for the next corner and edge.</>, { kind: "f2l", alg: F2L_BASIC[1].alg }),
        choice("What makes most solvers faster at this stage?", ["Fewer pauses", "Turning faster", "Learning more algorithms"]),
        cube("Slow solves", <>Do 5 solves at half speed without a single pause. Slower turning, faster times.</>, { done: "Done", link: { to: "/", label: "Open the timer" } }),
      ],
    },
    {
      id: "a-xcross",
      title: "Cross plus a pair",
      steps: () => [
        learn("XCross", <>Plan the cross <B>and the first pair</B> in inspection. It saves a whole look.</>, iso("z2", ["centres", "DR", "DF", "DL", "DB", "DFR", "FR"])),
        cube("Try it", <>Turn on XCross mode in the cross trainer and plan both.</>, { done: "Done", link: { to: "/trainer/cross", label: "Open the cross trainer" } }),
      ],
    },
    {
      id: "a-beyond",
      title: "Beyond CFOP",
      steps: () => [
        learn("ZBLL", <>Solve the whole last layer in one algorithm when the edges are already oriented: 472 cases, for the very dedicated.</>, { kind: "ll", state: heldCase(PLL_CASES[0].alg), mode: "full", arrows: true }),
        learn("Blindfolded", <>Memorise the cube, put on a blindfold and solve it. A completely different skill, and great fun.</>),
        cube("Explore", <>Have a look at the blindfolded section.</>, { done: "Done", link: { to: "/bld", label: "Open Blindfolded" } }),
      ],
    },
  ],
};

export const UNITS: Unit[] = [basics, beginner, lastLayer, f2l, pll, oll, advanced];
export const LESSONS: Record<string, { lesson: Lesson; unit: Unit; index: number }> = Object.fromEntries(UNITS.flatMap((u) => u.lessons.map((l, index) => [l.id, { lesson: l, unit: u, index }])));

/** Placement levels: what the learner already knows, and which units that lets them skip. */
export const LEVELS = [
  { id: "new", title: "I've never solved it", text: "Start from the very beginning.", skip: [] as string[], check: [] as string[] },
  { id: "beginner", title: "I can solve it with a beginner method", text: "Skip the basics and the first solve.", skip: ["basics", "beginner"], check: ["basics", "beginner"] },
  { id: "4lll", title: "I know 4-look last layer", text: "Start with F2L and full PLL.", skip: ["basics", "beginner", "4lll"], check: ["basics", "4lll"] },
  { id: "cfop", title: "I solve with full CFOP", text: "Go straight to getting faster.", skip: ["basics", "beginner", "4lll", "f2l", "pll", "oll"], check: ["4lll", "pll", "oll"] },
] as const;

