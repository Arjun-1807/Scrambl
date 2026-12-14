/// <reference lib="webworker" />
import { warmup, getCrossTable, solvePieces, SLOTS, crossDistance } from "../cube/f2lsolver.ts";
import { randomSubsetCubie } from "../cube/solver333.ts";
import { type Cubie, randomInt, parity } from "../cube/cube.ts";

let byDist: Int32Array[] | null = null;
function crossBuckets() {
  if (byDist) return byDist;
  const t = getCrossTable();
  const counts: number[] = [];
  for (let i = 0; i < t.length; i++) if (t[i] >= 0) counts[t[i]] = (counts[t[i]] ?? 0) + 1;
  byDist = counts.map((n) => new Int32Array(n));
  const fill = counts.map(() => 0);
  for (let i = 0; i < t.length; i++) if (t[i] >= 0) byDist[t[i]][fill[t[i]]++] = i;
  return byDist;
}

const ALL_C = [0, 1, 2, 3, 4, 5, 6, 7];
const ALL_E = [...Array(12).keys()];

/** Random cubie (cross on D) whose optimal cross is exactly n moves. */
function crossState(n: number): Cubie {
  const b = crossBuckets()[n];
  const idx = b[randomInt(b.length)];
  const coords = [Math.floor(idx / 13824) % 24, Math.floor(idx / 576) % 24, Math.floor(idx / 24) % 24, idx % 24];
  // place cross pieces 4..7 at given (pos, ori), randomize the rest
  for (;;) {
    const c = randomSubsetCubie({ cornerPerm: ALL_C, cornerOri: ALL_C, edgePerm: ALL_E, edgeOri: ALL_E });
    const ep = new Array(12).fill(-1), eo = new Array(12).fill(0);
    coords.forEach((co, k) => {
      ep[co >> 1] = 4 + k;
      eo[co >> 1] = co & 1;
    });
    const others = [0, 1, 2, 3, 8, 9, 10, 11].sort(() => Math.random() - 0.5);
    let j = 0;
    for (let p = 0; p < 12; p++) if (ep[p] < 0) {
      ep[p] = others[j++];
      eo[p] = randomInt(2);
    }
    // fix edge orientation parity using a non-cross edge
    const sum = eo.reduce((a, b) => a + b, 0);
    if (sum % 2) {
      const p = ep.findIndex((x) => x < 4 || x > 7);
      eo[p] ^= 1;
    }
    if (parity(ep) !== parity(c.cp)) {
      // swap two non-cross edges
      const ps = ep.map((x, p) => [x, p]).filter(([x]) => x < 4 || x > 7).map(([, p]) => p);
      [ep[ps[0]], ep[ps[1]]] = [ep[ps[1]], ep[ps[0]]];
      [eo[ps[0]], eo[ps[1]]] = [eo[ps[1]], eo[ps[0]]];
    }
    const out = { cp: c.cp, co: c.co, ep, eo };
    if (crossDistance(out) === n) return out;
  }
}

export interface F2LGenOptions {
  slot: number; // 0..3
  otherSlots: "solved" | "random";
  pieces: "top" | "anywhere";
}
function f2lState(o: F2LGenOptions): Cubie {
  const slot = SLOTS[o.slot];
  const otherC = SLOTS.filter((_, i) => i !== o.slot).map((s) => s.corner);
  const otherE = SLOTS.filter((_, i) => i !== o.slot).map((s) => s.edge);
  const cornerPerm = [0, 1, 2, 3, slot.corner, ...(o.otherSlots === "random" ? otherC : [])];
  const edgePerm = [0, 1, 2, 3, slot.edge, ...(o.otherSlots === "random" ? otherE : [])];
  for (let tries = 0; tries < 1000; tries++) {
    const c = randomSubsetCubie({ cornerPerm, cornerOri: cornerPerm, edgePerm, edgeOri: edgePerm });
    const cpos = c.cp.indexOf(slot.corner), epos = c.ep.indexOf(slot.edge);
    const solved = cpos === slot.corner && c.co[cpos] === 0 && epos === slot.edge && c.eo[epos] === 0;
    if (solved) continue;
    if (o.pieces === "top" && (cpos > 3 || epos > 3)) continue;
    return c;
  }
  return randomSubsetCubie({ cornerPerm, cornerOri: cornerPerm, edgePerm, edgeOri: edgePerm });
}

self.onmessage = (e: MessageEvent) => {
  const { id, type, payload } = e.data;
  try {
    let result: unknown;
    if (type === "warmup") {
      warmup(payload?.slots ?? [0, 1, 2, 3], payload?.big ?? true);
      result = true;
    } else if (type === "crossState") {
      result = crossState(payload.n);
    } else if (type === "crossCounts") {
      result = crossBuckets().map((b) => b.length);
    } else if (type === "f2lState") {
      result = f2lState(payload);
    } else if (type === "solve") {
      result = solvePieces(payload.cubie, payload.opts);
    } else if (type === "crossDistance") {
      result = crossDistance(payload.cubie);
    }
    (self as unknown as Worker).postMessage({ id, result });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String(err) });
  }
};
