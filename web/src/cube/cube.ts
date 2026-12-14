// 3x3 facelet model. Every position holds a sticker id 0..53; color = floor(id / 9).
// Facelet order: U(0-8) R(9-17) F(18-26) D(27-35) L(36-44) B(45-53), each face row-major
// as seen in the standard net (same numbering as Kociemba's facelet string).
// Coordinates: x to the right, y up, z towards the viewer (F).

export type Vec = [number, number, number];
export type Perm = Int8Array; // to[i] = j  (sticker at i moves to j)
export type State = Uint8Array; // state[pos] = sticker id

export const FACES = ["U", "R", "F", "D", "L", "B"] as const;
export type Face = (typeof FACES)[number];

const NORMALS: Vec[] = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
  [0, -1, 0],
  [-1, 0, 0],
  [0, 0, -1],
];

function stickerPos(face: number, r: number, c: number): Vec {
  switch (face) {
    case 0: return [c - 1, 1, r - 1];
    case 1: return [1, 1 - r, 1 - c];
    case 2: return [c - 1, 1 - r, 1];
    case 3: return [c - 1, -1, 1 - r];
    case 4: return [-1, 1 - r, c - 1];
    default: return [1 - c, 1 - r, -1];
  }
}

export const POS: Vec[] = [];
export const NORM: Vec[] = [];
for (let f = 0; f < 6; f++)
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      POS.push(stickerPos(f, r, c));
      NORM.push(NORMALS[f]);
    }

const key = (p: Vec, n: Vec) => `${p.join(",")}|${n.join(",")}`;
const INDEX = new Map<string, number>();
for (let i = 0; i < 54; i++) INDEX.set(key(POS[i], NORM[i]), i);

const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// clockwise quarter turn (looking at the face whose normal is n): v' = n(n.v) - n x v
function rotCW(v: Vec, n: Vec): Vec {
  const d = dot(n, v);
  const c = cross(n, v);
  return [n[0] * d - c[0], n[1] * d - c[1], n[2] * d - c[2]].map((x) => x + 0) as Vec;
}

function quarterPerm(n: Vec, layers: number[]): Perm {
  const to = new Int8Array(54);
  for (let i = 0; i < 54; i++) {
    if (layers.includes(dot(POS[i], n))) {
      const j = INDEX.get(key(rotCW(POS[i], n), rotCW(NORM[i], n)));
      if (j === undefined) throw new Error("bad rotation");
      to[i] = j;
    } else to[i] = i;
  }
  return to;
}

export function composePerm(a: Perm, b: Perm): Perm {
  // first a, then b
  const to = new Int8Array(54);
  for (let i = 0; i < 54; i++) to[i] = b[a[i]];
  return to;
}
export function invertPerm(a: Perm): Perm {
  const to = new Int8Array(54);
  for (let i = 0; i < 54; i++) to[a[i]] = i;
  return to;
}
export const IDENTITY: Perm = Int8Array.from({ length: 54 }, (_, i) => i);

// Base moves: [normal, layers]
const BASE: Record<string, [Vec, number[]]> = {
  U: [[0, 1, 0], [1]], D: [[0, -1, 0], [1]],
  R: [[1, 0, 0], [1]], L: [[-1, 0, 0], [1]],
  F: [[0, 0, 1], [1]], B: [[0, 0, -1], [1]],
  u: [[0, 1, 0], [1, 0]], d: [[0, -1, 0], [1, 0]],
  r: [[1, 0, 0], [1, 0]], l: [[-1, 0, 0], [1, 0]],
  f: [[0, 0, 1], [1, 0]], b: [[0, 0, -1], [1, 0]],
  M: [[-1, 0, 0], [0]], E: [[0, -1, 0], [0]], S: [[0, 0, 1], [0]],
  x: [[1, 0, 0], [-1, 0, 1]], y: [[0, 1, 0], [-1, 0, 1]], z: [[0, 0, 1], [-1, 0, 1]],
};

export const MOVE_PERMS = new Map<string, Perm>();
for (const [name, [n, layers]] of Object.entries(BASE)) {
  const q = quarterPerm(n, layers);
  const h = composePerm(q, q);
  const t = composePerm(h, q);
  MOVE_PERMS.set(name, q);
  MOVE_PERMS.set(name + "2", h);
  MOVE_PERMS.set(name + "'", t);
  MOVE_PERMS.set(name + "2'", h);
  if ("UDRLFB".includes(name)) {
    const w = name.toLowerCase();
    MOVE_PERMS.set(name + "w", MOVE_PERMS.get(w) ?? quarterPerm(n, [1, 0]));
  }
}
for (const w of "UDRLFB") {
  const lower = w.toLowerCase();
  const q = MOVE_PERMS.get(lower)!;
  MOVE_PERMS.set(w + "w", q);
  MOVE_PERMS.set(w + "w2", MOVE_PERMS.get(lower + "2")!);
  MOVE_PERMS.set(w + "w'", MOVE_PERMS.get(lower + "'")!);
  MOVE_PERMS.set(w + "w2'", MOVE_PERMS.get(lower + "2")!);
}

// ---------------- alg parsing ----------------
// Supports moves, primes, 2/2', wide (Rw, r), slices, rotations, parentheses with
// repetition "(R U)2", commutators "[A, B]" and conjugates "[A: B]".
export function tokenize(alg: string): string[] {
  return alg
    .replace(/[’`´]/g, "'")
    .replace(/([\[\]\(\),:])/g, " $1 ")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((t) => (/^[\[\]\(\),:]$/.test(t) ? [t] : splitMoves(t)));
}
function splitMoves(t: string): string[] {
  const out: string[] = [];
  const re = /([UDRLFBudrlfbMESxyz]w?)(\d*)('?)|\)(\d+)/g;
  let m: RegExpExecArray | null;
  let consumed = 0;
  while ((m = re.exec(t))) {
    if (m.index !== consumed) throw new Error(`Cannot parse "${t}"`);
    consumed = re.lastIndex;
    out.push(m[0]);
  }
  if (consumed !== t.length) {
    // repetition count after ')' arrives as a separate token, e.g. "2"
    if (/^\d+'?$/.test(t) || t === "'") return [t];
    throw new Error(`Cannot parse "${t}"`);
  }
  return out;
}

function normMove(tok: string): string {
  const m = /^([UDRLFBudrlfbMESxyz]w?)(\d*)('?)$/.exec(tok);
  if (!m) throw new Error(`Bad move ${tok}`);
  let n = m[2] === "" ? 1 : parseInt(m[2], 10);
  if (m[3]) n = -n;
  n = ((n % 4) + 4) % 4;
  if (n === 0) return "";
  return m[1] + (n === 1 ? "" : n === 2 ? "2" : "'");
}

export function invertMove(mv: string): string {
  if (mv.endsWith("2")) return mv;
  if (mv.endsWith("'")) return mv.slice(0, -1);
  return mv + "'";
}

/** Expand any supported notation into a flat list of moves. */
export function expandAlg(alg: string): string[] {
  const toks = tokenize(alg);
  let i = 0;
  function parseSeq(stop: string[]): string[] {
    const out: string[] = [];
    while (i < toks.length && !stop.includes(toks[i])) {
      const t = toks[i];
      if (t === "(") {
        i++;
        const inner = parseSeq([")"]);
        i++; // ')'
        let rep = 1;
        let inv = false;
        if (i < toks.length && /^\d+'?$/.test(toks[i])) {
          rep = parseInt(toks[i], 10);
          inv = toks[i].endsWith("'");
          i++;
        } else if (i < toks.length && toks[i] === "'") {
          inv = true;
          i++;
        }
        const block = inv ? invertSeq(inner) : inner;
        for (let k = 0; k < rep; k++) out.push(...block);
      } else if (t === "[") {
        i++;
        const a = parseSeq([",", ":"]);
        const sep = toks[i++];
        const b = parseSeq(["]"]);
        i++; // ']'
        if (sep === ",") out.push(...a, ...b, ...invertSeq(a), ...invertSeq(b));
        else out.push(...a, ...b, ...invertSeq(a));
      } else if (/^\d+'?$/.test(t)) {
        i++; // stray count
      } else {
        const n = normMove(t);
        if (n) out.push(n);
        i++;
      }
    }
    return out;
  }
  return parseSeq([]);
}

export function invertSeq(seq: string[]): string[] {
  return seq.slice().reverse().map(invertMove);
}
export function invertAlg(alg: string): string {
  return invertSeq(expandAlg(alg)).join(" ");
}

export function algPerm(alg: string | string[]): Perm {
  const seq = typeof alg === "string" ? expandAlg(alg) : alg;
  let p = IDENTITY;
  for (const m of seq) {
    const mp = MOVE_PERMS.get(m);
    if (!mp) throw new Error(`Unknown move ${m}`);
    p = composePerm(p, mp);
  }
  return p;
}

export function solved(): State {
  return Uint8Array.from({ length: 54 }, (_, i) => i);
}
export function applyPerm(s: State, p: Perm): State {
  const out = new Uint8Array(54);
  for (let i = 0; i < 54; i++) out[p[i]] = s[i];
  return out;
}
export function applyAlg(s: State, alg: string | string[]): State {
  return applyPerm(s, algPerm(alg));
}
export const colorOf = (sticker: number) => Math.floor(sticker / 9);

/** Rotate the whole cube so the centers are back in standard position (U on top, F front). */
export function normalizeOrientation(s: State): { state: State; rotation: string } {
  const rots = ["", "y", "y2", "y'"];
  const tops = ["", "x", "x2", "x'", "z", "z'"];
  for (const t of tops)
    for (const r of rots) {
      const alg = `${t} ${r}`.trim();
      const st = alg ? applyAlg(s, alg) : s;
      if (colorOf(st[4]) === 0 && colorOf(st[22]) === 2) return { state: st, rotation: alg };
    }
  return { state: s, rotation: "" };
}

export function countMoves(alg: string, metric: "htm" | "stm" | "qtm" = "htm"): number {
  let n = 0;
  for (const m of expandAlg(alg)) {
    const base = m[0];
    if ("xyz".includes(base)) continue;
    const slice = "MES".includes(base);
    const half = m.includes("2");
    if (metric === "stm") n += 1;
    else if (metric === "qtm") n += (half ? 2 : 1) * (slice ? 2 : 1);
    else n += slice ? 2 : 1;
  }
  return n;
}

export function isSolved(s: State): boolean {
  for (let f = 0; f < 6; f++) {
    const c = colorOf(s[f * 9 + 4]);
    for (let k = 0; k < 9; k++) if (colorOf(s[f * 9 + k]) !== c) return false;
  }
  return true;
}

// ---------------- cubies ----------------
// Kociemba order. Each entry lists facelets, U/D facelet first.
export const CORNER_FACELETS = [
  [8, 9, 20], // URF
  [6, 18, 38], // UFL
  [0, 36, 47], // ULB
  [2, 45, 11], // UBR
  [29, 26, 15], // DFR
  [27, 44, 24], // DLF
  [33, 53, 42], // DBL
  [35, 17, 51], // DRB
];
export const CORNER_NAMES = ["UFR", "UFL", "UBL", "UBR", "DFR", "DFL", "DBL", "DBR"];
export const EDGE_FACELETS = [
  [5, 10], // UR
  [7, 19], // UF
  [3, 37], // UL
  [1, 46], // UB
  [32, 16], // DR
  [28, 25], // DF
  [30, 43], // DL
  [34, 52], // DB
  [23, 12], // FR
  [21, 41], // FL
  [50, 39], // BL
  [48, 14], // BR
];
export const EDGE_NAMES = ["UR", "UF", "UL", "UB", "DR", "DF", "DL", "DB", "FR", "FL", "BL", "BR"];

export interface Cubie {
  cp: number[];
  co: number[];
  ep: number[];
  eo: number[];
}

/** Convert facelets (with centers in any orientation) to cubie representation relative to the centers. */
export function toCubie(s: State): Cubie {
  const faceOfColor: number[] = [];
  for (let f = 0; f < 6; f++) faceOfColor[colorOf(s[f * 9 + 4])] = f;
  const col = (i: number) => faceOfColor[colorOf(s[i])];
  const cp: number[] = [], co: number[] = [], ep: number[] = [], eo: number[] = [];
  const cornerFaces = CORNER_FACELETS.map((fs) => fs.map((i) => Math.floor(i / 9)));
  const edgeFaces = EDGE_FACELETS.map((fs) => fs.map((i) => Math.floor(i / 9)));
  for (let i = 0; i < 8; i++) {
    const cols = CORNER_FACELETS[i].map(col);
    let ori = 0;
    for (; ori < 3; ori++) if (cols[ori] === 0 || cols[ori] === 3) break;
    const c1 = cols[(ori + 1) % 3], c2 = cols[(ori + 2) % 3];
    const j = cornerFaces.findIndex((f) => f[1] === c1 && f[2] === c2);
    cp.push(j);
    co.push(ori % 3);
  }
  for (let i = 0; i < 12; i++) {
    const cols = EDGE_FACELETS[i].map(col);
    let j = edgeFaces.findIndex((f) => f[0] === cols[0] && f[1] === cols[1]);
    if (j >= 0) {
      ep.push(j);
      eo.push(0);
    } else {
      j = edgeFaces.findIndex((f) => f[0] === cols[1] && f[1] === cols[0]);
      ep.push(j);
      eo.push(1);
    }
  }
  return { cp, co, ep, eo };
}

export function fromCubie(c: Cubie): State {
  const s = solved();
  for (let i = 0; i < 8; i++) {
    const fs = CORNER_FACELETS[c.cp[i]];
    for (let k = 0; k < 3; k++) s[CORNER_FACELETS[i][(k + c.co[i]) % 3]] = fs[k];
  }
  for (let i = 0; i < 12; i++) {
    const fs = EDGE_FACELETS[c.ep[i]];
    for (let k = 0; k < 2; k++) s[EDGE_FACELETS[i][(k + c.eo[i]) % 2]] = fs[k];
  }
  return s;
}

// Face-turn cubie move tables (18 moves: U U2 U' R R2 R' F ... B'), derived from the facelet model.
export const FACE_MOVES = ["U", "U2", "U'", "R", "R2", "R'", "F", "F2", "F'", "D", "D2", "D'", "L", "L2", "L'", "B", "B2", "B'"];
export const CUBIE_MOVES: Cubie[] = FACE_MOVES.map((m) => toCubie(applyAlg(solved(), m)));

export function cubieMultiply(a: Cubie, b: Cubie): Cubie {
  // apply b after a
  const cp = [], co = [], ep = [], eo = [];
  for (let i = 0; i < 8; i++) {
    cp.push(a.cp[b.cp[i]]);
    co.push((a.co[b.cp[i]] + b.co[i]) % 3);
  }
  for (let i = 0; i < 12; i++) {
    ep.push(a.ep[b.ep[i]]);
    eo.push((a.eo[b.ep[i]] + b.eo[i]) % 2);
  }
  return { cp, co, ep, eo };
}

export function randomInt(n: number) {
  return Math.floor(Math.random() * n);
}
export function parity(p: number[]) {
  let s = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) s ^= 1;
  return s;
}
