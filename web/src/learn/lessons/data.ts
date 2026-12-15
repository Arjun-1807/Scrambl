// Cases and algorithms taught in the lessons. Every hold/recognition rule here is checked
// by scripts/test-lessons.ts (`npm run test:lessons`), so keep the structured fields in step
// with the wording.

/** Corner positions of the top layer as seen from above, and where a sticker can face. */
export type CornerPos = "FL" | "FR" | "BR" | "BL";
export type Facing = "up" | "front" | "right" | "back" | "left";

// ---------- 4-look last layer ----------

/** Step 1: edge orientation. `flipped`: U edges NOT showing yellow (UR=0, UF=1, UL=2, UB=3). */
export const EO_CASES = [
  { id: "line", name: "Line", flipped: [1, 3], alg: "F R U R' U' F'", hold: "Hold the line left-to-right (horizontal)." },
  { id: "L", name: "L shape", flipped: [0, 1], alg: "F U R U' R' F'", hold: "Hold the L at the back-left: yellow edges at the back and on the left." },
  { id: "dot", name: "Dot", flipped: [0, 1, 2, 3], alg: "F R U R' U' F' f R U R' U' f'", hold: "Any angle. It's the line alg followed by the same moves with a wide f." },
] as const;

/** Step 2: orient corners (OCLL). `facing`: where the yellow sticker of each corner points in the held position. */
export const OCLL_CASES: { id: string; name: string; nick?: string; oll: string; alg: string; facing: Record<CornerPos, Facing>; hold: string; note: string }[] = [
  {
    id: "sune",
    name: "Sune",
    oll: "27",
    alg: "R U R' U R U2 R'",
    facing: { FL: "up", FR: "front", BR: "right", BL: "back" },
    hold: "One corner has yellow on top: put it at the front-left. The front-right corner's yellow faces you.",
    note: "You already know this one: it's the 'yellow edges' alg from the beginner method.",
  },
  {
    id: "antisune",
    name: "Antisune",
    oll: "26",
    alg: "R U2 R' U' R U' R'",
    facing: { FL: "front", FR: "right", BR: "up", BL: "left" },
    hold: "One corner has yellow on top: put it at the back-right. The front-left corner's yellow faces you.",
    note: "It's Sune done backwards (the inverse), so it feels familiar quickly.",
  },
  {
    id: "h",
    name: "H",
    nick: "double headlights",
    oll: "21",
    alg: "R U2 R' U' R U R' U' R U' R'",
    facing: { FL: "front", FR: "front", BR: "back", BL: "back" },
    hold: "No yellow corners on top; two yellow stickers face front and two face back. Hold them front and back.",
    note: "Three R-trigger chunks in a row: R U2 R' · U' R U R' · U' R U' R'.",
  },
  {
    id: "pi",
    name: "Pi",
    nick: "bruno",
    oll: "22",
    alg: "R U2 R2 U' R2 U' R2 U2 R",
    facing: { FL: "left", FR: "front", BR: "back", BL: "left" },
    hold: "No yellow corners on top; a pair of yellow 'headlights' on one side. Hold the headlights on the left.",
    note: "Only R and U moves. The R2s are easiest as one wrist turn each way.",
  },
  {
    id: "u",
    name: "U",
    nick: "headlights",
    oll: "23",
    alg: "R2 D' R U2 R' D R U2 R",
    facing: { FL: "up", FR: "up", BR: "back", BL: "back" },
    hold: "Two yellow corners next to each other on top: put them at the front. The other two make headlights at the back.",
    note: "The D moves are done with the left ring finger, or the right thumb on the bottom.",
  },
  {
    id: "t",
    name: "T",
    nick: "chameleon",
    oll: "24",
    alg: "r U R' U' r' F R F'",
    facing: { FL: "front", FR: "up", BR: "up", BL: "back" },
    hold: "Two yellow corners next to each other on top: put them on the right. The other two face front and back.",
    note: "A wide-r version of the 4-moves, then the 'sledgehammer' ending F R F'.",
  },
  {
    id: "l",
    name: "L",
    nick: "bowtie",
    oll: "25",
    alg: "F' r U R' U' r' F R",
    facing: { FL: "up", FR: "front", BR: "up", BL: "left" },
    hold: "Two yellow corners diagonal from each other on top: hold them at front-left and back-right, with the front-right corner's yellow facing you.",
    note: "Same inner part as the T case, wrapped in F' … F R.",
  },
];

/** Step 3: corner permutation. `headlights`: which side(s) must show headlights when you start. */
export const CP_CASES = [
  { id: "T", name: "T perm", headlights: ["left"] as const, alg: "R U R' U' R' F R2 U' R' U' R U R' F'", hold: "Headlights on exactly one side: hold them on the left." },
  { id: "Y", name: "Y perm", headlights: [] as const, alg: "F R U' R' U' R U R' F' R U R' U' R' F R F'", hold: "No headlights on any side: any angle." },
  { id: "Aa", name: "Aa perm (alternative)", headlights: ["back"] as const, alg: "x R' U R' D2 R U' R' D2 R2 x'", hold: "Headlights on one side: hold them at the back." },
];

/** Step 4: edge permutation (corners already solved). `goes`: where the edge at each side belongs. */
export const EP_CASES: { id: string; name: string; alg: string; goes: Record<"front" | "right" | "back" | "left", "front" | "right" | "back" | "left">; hold: string; note: string }[] = [
  {
    id: "Ua",
    name: "Ua perm",
    alg: "M2 U M U2 M' U M2",
    goes: { back: "back", front: "right", right: "left", left: "front" },
    hold: "One solved side: put it at the back. The front edge belongs on the right.",
    note: "If you dislike M moves, R U' R U R U R U' R' U' R2 does the same.",
  },
  {
    id: "Ub",
    name: "Ub perm",
    alg: "M2 U' M U2 M' U' M2",
    goes: { back: "back", front: "left", left: "right", right: "front" },
    hold: "One solved side: put it at the back. The front edge belongs on the left.",
    note: "Ua with every U reversed.",
  },
  {
    id: "H",
    name: "H perm",
    alg: "M2 U M2 U2 M2 U M2",
    goes: { front: "back", back: "front", left: "right", right: "left" },
    hold: "No solved side, and each edge belongs on the opposite side.",
    note: "Symmetric: it works from the front or the back.",
  },
  {
    id: "Z",
    name: "Z perm",
    alg: "M' U M2 U M2 U M' U2 M2",
    goes: { front: "left", left: "front", back: "right", right: "back" },
    hold: "No solved side, and edges swap with a neighbour: hold it so the front and left edges swap (and the back and right).",
    note: "Do the AUF (a final U turn) if the top isn't lined up at the end.",
  },
];

// ---------- F2L ----------

/**
 * F2L examples for the front-right slot, white cross on the bottom, yellow on top.
 * `corner`: where the slot's corner sits and where its white sticker faces; `edge`: where the slot's
 * edge sits and where its front-colour sticker faces. `then`: for set-up cases, the moves
 * after which the named basic case appears (the text says so).
 */
export interface F2LDemo {
  id: string;
  name: string;
  alg: string;
  corner: { at: "UFR" | "UFL" | "UBR" | "UBL" | "DFR"; white: "up" | "down" | "front" | "right" | "left" | "back" };
  edge: { at: "UF" | "UR" | "UB" | "UL" | "FR"; front: "up" | "front" | "right" | "left" | "back" };
  text: string;
  then?: { after: string; basic: string };
}

export const F2L_BASIC: F2LDemo[] = [
  {
    id: "split-right",
    name: "Split pair (right hand)",
    alg: "R U R'",
    corner: { at: "UFR", white: "right" },
    edge: { at: "UB", front: "up" },
    text: "The corner is right above the slot with white facing right, and the edge is at the back. R takes the corner to the back, U brings it round to the front with the edge right next to it, and R' drops the pair in.",
  },
  {
    id: "split-left",
    name: "Split pair (left hand, from the front)",
    alg: "F' U' F",
    corner: { at: "UFR", white: "front" },
    edge: { at: "UL", front: "left" },
    text: "The mirror image: white facing front and the edge on the left. F' takes the corner to the left, U' brings it back with the edge next to it, and F drops the pair in.",
  },
  {
    id: "joined",
    name: "Pair already joined",
    alg: "R U' R'",
    corner: { at: "UFL", white: "left" },
    edge: { at: "UF", front: "up" },
    text: "Corner and edge are already stuck together correctly on the top, away from the slot. Lift the slot (R), bring the pair over it (U'), and put it in (R').",
  },
  {
    id: "four-right",
    name: "Edge next to the corner (4 moves)",
    alg: "U R U' R'",
    corner: { at: "UFR", white: "front" },
    edge: { at: "UR", front: "up" },
    text: "Corner and edge are already joined, sitting right above their slot. U moves the pair out of the way, R lifts the slot, U' brings the pair back over it and R' puts it in.",
  },
  {
    id: "four-front",
    name: "Edge next to the corner (mirror)",
    alg: "U' F' U F",
    corner: { at: "UFR", white: "right" },
    edge: { at: "UF", front: "front" },
    text: "The mirror of the last one, using the front face: U' moves the pair away, F' lifts the slot, U brings the pair back and F puts it in.",
  },
];

export const F2L_SETUP: F2LDemo[] = [
  {
    id: "white-up",
    name: "Corner with white on top",
    alg: "R U2 R' U' R U R'",
    corner: { at: "UFR", white: "up" },
    edge: { at: "UR", front: "up" },
    then: { after: "R U2 R' U'", basic: "split-right" },
    text: "White facing up can never go straight in. R U2 R' carries the corner across the top so white ends up facing sideways (the edge dips into the back slot and comes back). U' then gives the first basic case, and R U R' inserts it.",
  },
  {
    id: "wrong-pair",
    name: "Pair joined the wrong way",
    alg: "U' R U' R' U R U R'",
    corner: { at: "UFR", white: "right" },
    edge: { at: "UR", front: "up" },
    then: { after: "U' R U' R' U", basic: "split-right" },
    text: "The edge is next to the corner but the colours don't match, so split them. U' R parks the corner in the back slot, U' moves the edge away, and R' brings the corner back. U then gives the first basic case, and R U R' inserts it.",
  },
  {
    id: "corner-in-slot",
    name: "Corner stuck in the slot",
    alg: "R U' R' U R U' R'",
    corner: { at: "DFR", white: "front" },
    edge: { at: "UR", front: "up" },
    then: { after: "R U' R'", basic: "four-right" },
    text: "The corner is in its slot but twisted. R U' R' takes it out (the edge dips into the back slot and comes back), leaving the pair joined above the slot. U R U' R' (the 4-move insert) puts it in.",
  },
];

// ---------- cross example ----------

export const CROSS_EXAMPLE = {
  scramble: "R' L2 U2 F' R2 F2 U' F2 R2 F R' F2 R' U2 F2 U2 F2 R U2 R2",
  solution: "R2 U' F2 U2 B2",
};
