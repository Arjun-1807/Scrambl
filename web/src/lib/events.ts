// Puzzle / scramble type registry (csTimer-style catalogue, minus anything smart-cube related).
import { subsetScramble } from "../cube/solver333.ts";

export interface EventDef {
  id: string;
  name: string;
  group: string;
  twisty?: string; // cubing.js puzzle id for previews
  inspection?: boolean;
  gen: () => Promise<string>;
}

async function wca(id: string): Promise<string> {
  const { randomScrambleForEvent } = await import("cubing/scramble");
  return (await randomScrambleForEvent(id)).toString();
}

function pick<T>(a: readonly T[]): T {
  return a[Math.floor(Math.random() * a.length)];
}

/** Random-move generator for an NxN cube using SiGN-like notation (R, Rw, 3Rw...). */
export function nxnRandomMoves(n: number, length: number): string {
  const axes = [["R", "L"], ["U", "D"], ["F", "B"]];
  const maxDepth = Math.floor(n / 2);
  const out: string[] = [];
  let lastAxis = -1;
  let usedOnAxis = new Set<string>();
  while (out.length < length) {
    const axis = Math.floor(Math.random() * 3);
    const face = pick(axes[axis]);
    const depth = 1 + Math.floor(Math.random() * maxDepth);
    const id = face + depth;
    if (axis === lastAxis) {
      if (usedOnAxis.has(id)) continue;
    } else {
      usedOnAxis = new Set();
    }
    usedOnAxis.add(id);
    lastAxis = axis;
    const base = depth === 1 ? face : depth === 2 ? face + "w" : `${depth}${face}w`;
    out.push(base + pick(["", "'", "2"]));
  }
  return out.join(" ");
}

/** Generic random-move generator for a set of move groups (moves within a group commute). */
function randomMoves(groups: string[][], length: number, suffixes = ["", "'", "2"]): string {
  const out: string[] = [];
  let lastGroup = -1;
  let used = new Set<string>();
  while (out.length < length) {
    const g = Math.floor(Math.random() * groups.length);
    const m = pick(groups[g]);
    if (g === lastGroup) {
      if (used.has(m)) continue;
    } else used = new Set();
    used.add(m);
    lastGroup = g;
    out.push(m + pick(suffixes));
  }
  return out.join(" ");
}

function relay(ids: string[]) {
  return async () => {
    const parts: string[] = [];
    for (const id of ids) parts.push(`${EVENT_MAP[id].name}: ${await EVENT_MAP[id].gen()}`);
    return parts.join("\n");
  };
}

export const EVENTS: EventDef[] = [
  // WCA
  { id: "333", name: "3x3x3", group: "WCA", twisty: "3x3x3", inspection: true, gen: () => wca("333") },
  { id: "222", name: "2x2x2", group: "WCA", twisty: "2x2x2", inspection: true, gen: () => wca("222") },
  { id: "444", name: "4x4x4", group: "WCA", twisty: "4x4x4", inspection: true, gen: () => wca("444") },
  { id: "555", name: "5x5x5", group: "WCA", twisty: "5x5x5", inspection: true, gen: () => wca("555") },
  { id: "666", name: "6x6x6", group: "WCA", twisty: "6x6x6", inspection: true, gen: () => wca("666") },
  { id: "777", name: "7x7x7", group: "WCA", twisty: "7x7x7", inspection: true, gen: () => wca("777") },
  { id: "333bf", name: "3x3x3 Blindfolded", group: "WCA", twisty: "3x3x3", gen: () => wca("333bf") },
  { id: "333fm", name: "3x3x3 Fewest Moves", group: "WCA", twisty: "3x3x3", gen: () => wca("333fm") },
  { id: "333oh", name: "3x3x3 One-Handed", group: "WCA", twisty: "3x3x3", inspection: true, gen: () => wca("333oh") },
  { id: "clock", name: "Clock", group: "WCA", twisty: "clock", inspection: true, gen: () => wca("clock") },
  { id: "minx", name: "Megaminx", group: "WCA", twisty: "megaminx", inspection: true, gen: () => wca("minx") },
  { id: "pyram", name: "Pyraminx", group: "WCA", twisty: "pyraminx", inspection: true, gen: () => wca("pyram") },
  { id: "skewb", name: "Skewb", group: "WCA", twisty: "skewb", inspection: true, gen: () => wca("skewb") },
  { id: "sq1", name: "Square-1", group: "WCA", twisty: "square1", inspection: true, gen: () => wca("sq1") },
  { id: "444bf", name: "4x4x4 Blindfolded", group: "WCA", twisty: "4x4x4", gen: () => wca("444bf") },
  { id: "555bf", name: "5x5x5 Blindfolded", group: "WCA", twisty: "5x5x5", gen: () => wca("555bf") },

  // 3x3 subsets (random state within the subset, solved by two-phase)
  { id: "333ll", name: "Last layer (LL)", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("ll") },
  { id: "333pll", name: "PLL", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("pll") },
  { id: "333zbll", name: "ZBLL (edges oriented)", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("zbll") },
  { id: "333coll", name: "Corners of LL (edges solved)", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("coll") },
  { id: "333lsll", name: "Last slot + LL", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("lsll") },
  { id: "333f2l", name: "F2L (cross solved)", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("f2l") },
  { id: "333cmll", name: "Roux CMLL + LSE", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("cmll") },
  { id: "333edges", name: "Edges only", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("edges") },
  { id: "333corners", name: "Corners only", group: "3x3 subsets", twisty: "3x3x3", gen: () => subsetScramble("corners") },
  { id: "333ru", name: "2-gen <R,U>", group: "3x3 subsets", twisty: "3x3x3", gen: async () => randomMoves([["R"], ["U"]], 25) },
  { id: "333rul", name: "3-gen <R,U,L>", group: "3x3 subsets", twisty: "3x3x3", gen: async () => randomMoves([["R", "L"], ["U"]], 25) },
  { id: "333mu", name: "Roux LSE <M,U>", group: "3x3 subsets", twisty: "3x3x3", gen: async () => randomMoves([["M"], ["U"]], 20) },
  { id: "333rm", name: "3x3x3 random moves", group: "3x3 subsets", twisty: "3x3x3", gen: async () => randomMoves([["R", "L"], ["U", "D"], ["F", "B"]], 25) },

  // Big cubes beyond WCA (random moves)
  { id: "888", name: "8x8x8", group: "Big cubes", gen: async () => nxnRandomMoves(8, 120) },
  { id: "999", name: "9x9x9", group: "Big cubes", gen: async () => nxnRandomMoves(9, 120) },
  { id: "101010", name: "10x10x10", group: "Big cubes", gen: async () => nxnRandomMoves(10, 120) },
  { id: "111111", name: "11x11x11", group: "Big cubes", gen: async () => nxnRandomMoves(11, 120) },
  { id: "444rm", name: "4x4x4 random moves", group: "Big cubes", twisty: "4x4x4", gen: async () => nxnRandomMoves(4, 40) },
  { id: "555rm", name: "5x5x5 random moves", group: "Big cubes", twisty: "5x5x5", gen: async () => nxnRandomMoves(5, 60) },

  // Relays
  { id: "r234", name: "Relay 2x2-4x4", group: "Relays", gen: relay(["222", "333", "444"]) },
  { id: "r2345", name: "Relay 2x2-5x5", group: "Relays", gen: relay(["222", "333", "444", "555"]) },
  { id: "r27", name: "Relay 2x2-7x7", group: "Relays", gen: relay(["222", "333", "444", "555", "666", "777"]) },
  { id: "rguild", name: "Guildford (mini)", group: "Relays", gen: relay(["222", "333", "444", "333oh", "pyram", "skewb", "sq1", "clock", "minx"]) },

  // Other
  { id: "none", name: "No scramble", group: "Other", gen: async () => "" },
];

export const EVENT_MAP: Record<string, EventDef> = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
export const EVENT_GROUPS = [...new Set(EVENTS.map((e) => e.group))];

export function eventName(id: string) {
  return EVENT_MAP[id]?.name ?? id;
}

export async function generateScramble(id: string): Promise<string> {
  const ev = EVENT_MAP[id] ?? EVENT_MAP["333"];
  try {
    return await ev.gen();
  } catch (e) {
    console.error("scramble failed", e);
    return nxnRandomMoves(3, 25);
  }
}
