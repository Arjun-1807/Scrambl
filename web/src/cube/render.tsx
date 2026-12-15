import { memo } from "react";
import { colorOf, type State } from "./cube.ts";
import { getSettings } from "../lib/store";

// unused / hidden stickers: a theme colour (SVG fill accepts var())
export const GRAY = "var(--t-sticker-off, #3a4152)";
const STROKE = "#0b0d12";

function palette(colors?: string[]) {
  return colors ?? getSettings().cubeColors;
}

/** 2D net (cross layout) of a 3x3 state. `mask` (54 booleans) grays out stickers. */
export const CubeNet = memo(function CubeNet({
  state,
  size = 14,
  colors,
  mask,
  labels,
  highlight,
  onSticker,
}: {
  state: State;
  size?: number;
  colors?: string[];
  mask?: boolean[];
  labels?: (string | null)[];
  highlight?: number[];
  onSticker?: (i: number) => void;
}) {
  const pal = palette(colors);
  // face offsets in units of stickers: U(3,0) L(0,3) F(3,3) R(6,3) B(9,3) D(3,6)
  const off: Record<number, [number, number]> = { 0: [3, 0], 4: [0, 3], 2: [3, 3], 1: [6, 3], 5: [9, 3], 3: [3, 6] };
  const gap = size * 0.12;
  const rects = [];
  for (let f = 0; f < 6; f++) {
    for (let k = 0; k < 9; k++) {
      const i = f * 9 + k;
      const x = (off[f][0] + (k % 3)) * size + (off[f][0] / 3) * gap * 2;
      const y = (off[f][1] + Math.floor(k / 3)) * size + (off[f][1] / 3) * gap * 2;
      const fill = mask && !mask[i] ? GRAY : pal[colorOf(state[i])];
      const hl = highlight?.includes(i);
      rects.push(
        <g key={i} onClick={onSticker ? () => onSticker(i) : undefined} style={onSticker ? { cursor: "pointer" } : undefined}>
          <rect x={x + 1} y={y + 1} width={size - 2} height={size - 2} rx={size * 0.15} fill={fill} stroke={hl ? "#ff2d75" : STROKE} strokeWidth={hl ? 3 : 1} />
          {labels?.[i] && (
            <text x={x + size / 2} y={y + size / 2 + size * 0.17} textAnchor="middle" fontSize={size * 0.48} fontWeight={700} fill="#111" style={{ pointerEvents: "none" }}>
              {labels[i]}
            </text>
          )}
        </g>,
      );
    }
  }
  const w = 12 * size + 6 * gap;
  const h = 9 * size + 4 * gap;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width={w} height={h} style={{ maxWidth: "100%", height: "auto" }}>
      {rects}
    </svg>
  );
});

/**
 * Top-down last-layer view with the side stickers of the U layer (OLL/PLL/ZBLL style).
 * mode "oll": side stickers shown only when they are the U color.
 */
export const LLView = memo(function LLView({
  state,
  size = 96,
  colors,
  mode = "full",
  arrows,
  mask,
}: {
  state: State;
  size?: number;
  colors?: string[];
  mode?: "full" | "oll";
  arrows?: [number, number][]; // pairs of U-face indices 0..8 for PLL arrows
  mask?: boolean[]; // facelet positions to show; the rest are grey
}) {
  const pal = palette(colors);
  const u = 10; // sticker unit, total grid = 3 stickers + 2 side strips (0.38 each)
  const side = 0.38 * u;
  const g = 0.9;
  const fill = (i: number) => {
    if (mask && !mask[i]) return GRAY;
    const c = colorOf(state[i]);
    if (mode === "oll") return c === 0 ? pal[0] : GRAY;
    return pal[c];
  };
  const items = [];
  // U face
  for (let k = 0; k < 9; k++) {
    const x = side + (k % 3) * u, y = side + Math.floor(k / 3) * u;
    items.push(<rect key={"u" + k} x={x + g / 2} y={y + g / 2} width={u - g} height={u - g} rx={1.2} fill={fill(k)} />);
  }
  // side stickers: B top row (B row0 is seen from behind: index 47,46,45 left->right from top view)
  const top = [47, 46, 45], right = [11, 10, 9], bottom = [18, 19, 20], left = [36, 37, 38];
  top.forEach((i, c) => items.push(<rect key={"b" + i} x={side + c * u + g / 2} y={g / 3} width={u - g} height={side - g} rx={0.8} fill={fill(i)} />));
  bottom.forEach((i, c) => items.push(<rect key={"f" + i} x={side + c * u + g / 2} y={side + 3 * u + g / 2} width={u - g} height={side - g} rx={0.8} fill={fill(i)} />));
  left.forEach((i, r) => items.push(<rect key={"l" + i} x={g / 3} y={side + r * u + g / 2} width={side - g} height={u - g} rx={0.8} fill={fill(i)} />));
  right.forEach((i, r) => items.push(<rect key={"r" + i} x={side + 3 * u + g / 2} y={side + r * u + g / 2} width={side - g} height={u - g} rx={0.8} fill={fill(i)} />));
  const total = 3 * u + 2 * side;
  const center = (k: number): [number, number] => [side + (k % 3) * u + u / 2, side + Math.floor(k / 3) * u + u / 2];
  return (
    <svg viewBox={`0 0 ${total} ${total}`} width={size} height={size}>
      <defs>
        <marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="#111" />
        </marker>
      </defs>
      <rect x={side - g / 2} y={side - g / 2} width={3 * u + g} height={3 * u + g} rx={1.5} fill={STROKE} />
      {items}
      {arrows?.map(([a, b], i) => {
        const [x1, y1] = center(a);
        const [x2, y2] = center(b);
        const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
        const sx = x1 + (dx / len) * 2.2, sy = y1 + (dy / len) * 2.2, ex = x2 - (dx / len) * 2.2, ey = y2 - (dy / len) * 2.2;
        return <line key={i} x1={sx} y1={sy} x2={ex} y2={ey} stroke="#111" strokeWidth={0.9} markerEnd="url(#ah)" />;
      })}
    </svg>
  );
});

/** Isometric view of U, F and R faces. `mask` grays stickers out (e.g. ignore non-F2L pieces). */
export const IsoCube = memo(function IsoCube({
  state,
  size = 110,
  colors,
  mask,
}: {
  state: State;
  size?: number;
  colors?: string[];
  mask?: boolean[];
}) {
  const pal = palette(colors);
  const fill = (i: number) => (mask && !mask[i] ? GRAY : pal[colorOf(state[i])]);
  // isometric axes
  const cx = 50, cy = 50, s = 13;
  const X: [number, number] = [Math.cos(Math.PI / 6) * s, Math.sin(Math.PI / 6) * s];
  const Z: [number, number] = [-Math.cos(Math.PI / 6) * s, Math.sin(Math.PI / 6) * s];
  const Y: [number, number] = [0, -s];
  const pt = (x: number, y: number, z: number) => [cx + x * X[0] + z * Z[0] + y * Y[0], cy + x * X[1] + z * Z[1] + y * Y[1]];
  const quad = (pts: number[][]) => pts.map((p) => p.join(",")).join(" ");
  const polys = [];
  // coordinates: x right (towards R), z toward viewer-left (F), y up. Cube spans 0..3.
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 3; c++) {
      // U face: row r from back (z=0) to front (z=3), col c left->right (x=0..3)
      const ui = r * 3 + c;
      const x0 = c, z0 = r;
      polys.push(<polygon key={"u" + ui} points={quad([pt(x0, 3, z0), pt(x0 + 1, 3, z0), pt(x0 + 1, 3, z0 + 1), pt(x0, 3, z0 + 1)])} fill={fill(ui)} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />);
      // F face (z = 3): row r from top, col c left->right
      const fi = 18 + r * 3 + c;
      polys.push(<polygon key={"f" + fi} points={quad([pt(c, 3 - r, 3), pt(c + 1, 3 - r, 3), pt(c + 1, 2 - r, 3), pt(c, 2 - r, 3)])} fill={fill(fi)} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />);
      // R face (x = 3): row r from top, col c from front (z=3) to back (z=0)
      const ri = 9 + r * 3 + c;
      polys.push(<polygon key={"r" + ri} points={quad([pt(3, 3 - r, 3 - c), pt(3, 3 - r, 2 - c), pt(3, 2 - r, 2 - c), pt(3, 2 - r, 3 - c)])} fill={fill(ri)} stroke={STROKE} strokeWidth={0.8} strokeLinejoin="round" />);
    }
  return (
    <svg viewBox="0 0 100 100" width={size} height={size}>
      {polys}
    </svg>
  );
});
