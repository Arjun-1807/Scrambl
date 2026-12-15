import { useState } from "react";
import { applyAlg, CORNER_FACELETS, CORNER_NAMES, EDGE_FACELETS, EDGE_NAMES, invertAlg, solved } from "../cube/cube";
import { IsoCube, LLView } from "../cube/render";
import { useSettings } from "../lib/store";
import CubePlayer from "../learn/CubePlayer";
import { F2LPic, LLPic } from "../learn/lessons/ui";
import type { Visual as V } from "./types";
import { IconRefresh } from "../components/Icons";

const CROSS_MASK = Array.from({ length: 54 }, (_, i) => [1, 3, 4, 5, 7, 10, 19, 37, 46].includes(i));
const PIECE_MASK = {
  centres: (i: number) => i % 9 === 4,
  edges: (i: number) => [1, 3, 5, 7].includes(i % 9),
  corners: (i: number) => [0, 2, 6, 8].includes(i % 9),
};

/** Facelet positions for a slot name, or a group of slots. */
const SLOT: Record<string, number[]> = { centres: [4, 13, 22, 31, 40, 49] };
EDGE_NAMES.forEach((n, i) => (SLOT[n] = EDGE_FACELETS[i]));
CORNER_NAMES.forEach((n, i) => (SLOT[n] = CORNER_FACELETS[i]));
const GROUPS: Record<string, string[]> = {
  cross: ["centres", "UR", "UF", "UL", "UB"],
  "U-layer": ["centres", "UR", "UF", "UL", "UB", "UFR", "UFL", "UBL", "UBR"],
  "D-layer": ["centres", "DR", "DF", "DL", "DB", "DFR", "DFL", "DBL", "DBR"],
  "E-layer": ["centres", "FR", "FL", "BL", "BR"],
};
function maskFor(show: string[]): boolean[] {
  const on = new Set<number>();
  for (const name of show.flatMap((n) => GROUPS[n] ?? [n])) for (const i of SLOT[name] ?? []) on.add(i);
  return Array.from({ length: 54 }, (_, i) => on.has(i));
}

const NAMES = ["White", "Red", "Green", "Yellow", "Orange", "Blue"];
/** Dark ink on light stickers, white ink on dark ones. */
function ink(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!m) return "#111";
  const n = parseInt(m[1], 16);
  const lum = 0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 150 ? "#1a1a1a" : "#ffffff";
}

function Sticker({ color, size, children }: { color: string; size: number; children?: React.ReactNode }) {
  return (
    <div className="grid place-items-center font-semibold" style={{ width: size, height: size, background: color, color: ink(color), borderRadius: size * 0.18, boxShadow: "inset 0 0 0 1px rgb(0 0 0 / .18)", fontSize: size * 0.42 }}>
      {children}
    </div>
  );
}

/** White–yellow, green–blue, red–orange: each pair joined by a line. */
function Opposites({ colors }: { colors: string[] }) {
  return (
    <div className="flex gap-8 sm:gap-12 py-2">
      {[[0, 3], [2, 5], [1, 4]].map(([a, b]) => (
        <div key={a} className="flex flex-col items-center">
          <Sticker color={colors[a]} size={52} />
          <span className="text-[12px] text-muted mt-1.5">{NAMES[a]}</span>
          <span className="w-px h-6 bg-[var(--t-line-strong)] my-1.5" />
          <span className="text-[12px] text-muted mb-1.5">{NAMES[b]}</span>
          <Sticker color={colors[b]} size={52} />
        </div>
      ))}
    </div>
  );
}

/** The cube unfolded, each face marked with its letter (white top, green front). */
function Faces({ colors, size }: { colors: string[]; size: number }) {
  const cell = Math.round(size / 3.5);
  // [face index into U R F D L B, column, row]
  const at: [number, string, number, number][] = [[0, "U", 1, 0], [4, "L", 0, 1], [2, "F", 1, 1], [1, "R", 2, 1], [5, "B", 3, 1], [3, "D", 1, 2]];
  return (
    <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(4, ${cell}px)`, gridTemplateRows: `repeat(3, ${cell}px)` }}>
      {at.map(([f, letter, c, r]) => (
        <div key={letter} style={{ gridColumn: c + 1, gridRow: r + 1 }}>
          <Sticker color={colors[f]} size={cell}>{letter}</Sticker>
        </div>
      ))}
    </div>
  );
}

/** 3D player with a replay button underneath. */
function Player({ setup, alg, size }: { setup: string; alg: string; size: number }) {
  const [nonce, setNonce] = useState(0);
  return (
    <div className="flex flex-col items-center gap-1">
      <CubePlayer setup={setup} alg={alg} nonce={nonce} size={size} tempo={0.9} />
      <button className="btn btn-sm btn-ghost" onClick={() => setNonce((n) => n + 1)}>
        <IconRefresh size={13} /> Replay
      </button>
    </div>
  );
}

/** 2D picture with a "watch it" switch to the 3D animation. */
function WithPlayer({ pic, alg, size }: { pic: React.ReactNode; alg: string; size: number }) {
  const [three, setThree] = useState(false);
  return (
    <div className="flex flex-col items-center gap-1">
      {three ? <Player setup={`z2 ${invertAlg(alg)}`} alg={alg} size={size} /> : <div className="grid place-items-center" style={{ minHeight: size * 0.75 }}>{pic}</div>}
      <button className="btn btn-sm btn-ghost" onClick={() => setThree(!three)}>
        {three ? "Show the picture" : "▶ Watch it in 3D"}
      </button>
    </div>
  );
}

export default function Visual({ v, size = 200 }: { v: V; size?: number }) {
  const [settings] = useSettings();
  switch (v.kind) {
    case "move":
      return <Player setup={v.setup ?? ""} alg={v.alg} size={size} />;
    case "ll3d":
      return <Player setup={`z2 ${invertAlg(v.alg)}`} alg={v.alg} size={size} />;
    case "case":
      return <WithPlayer pic={<LLPic state={v.state} mode={v.mode} arrows={v.arrows} size={Math.round(size * 0.62)} />} alg={v.alg} size={size} />;
    case "ll":
      return <LLPic state={v.state} mode={v.mode} arrows={v.arrows} size={Math.round(size * 0.62)} />;
    case "f2l":
      return <WithPlayer pic={<F2LPic alg={v.alg} size={Math.round(size * 0.62)} />} alg={v.alg} size={size} />;
    case "pieces": {
      const f = PIECE_MASK[v.which];
      return <IsoCube state={solved()} size={Math.round(size * 0.7)} mask={Array.from({ length: 54 }, (_, i) => f(i))} colors={settings.cubeColors} />;
    }
    case "cross":
      return <LLView state={solved()} size={Math.round(size * 0.62)} mask={CROSS_MASK} colors={settings.cubeColors} />;
    case "iso":
      return <IsoCube state={applyAlg(solved(), v.setup ?? "")} size={Math.round(size * 0.95)} mask={v.show ? maskFor(v.show) : undefined} colors={settings.cubeColors} />;
    case "opposites":
      return <Opposites colors={settings.cubeColors} />;
    case "faces":
      return <Faces colors={settings.cubeColors} size={size} />;
    case "node":
      return <>{v.node}</>;
  }
}
