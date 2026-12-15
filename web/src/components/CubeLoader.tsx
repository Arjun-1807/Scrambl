import type { CSSProperties, ReactNode } from "react";
import { DEFAULT_SETTINGS, useSettings } from "../lib/store";

/**
 * Loading indicator: a small 3D cube whose top layer keeps turning (U, U, U, U).
 * Pure CSS 3D: two slabs (top third, bottom two thirds), each a box of six faces.
 * Colours follow the cube colours in Settings (U R F D L B).
 */
export default function CubeLoader({ size = 40, className = "" }: { size?: number; className?: string }) {
  const [settings] = useSettings();
  const c = settings.cubeColors ?? DEFAULT_SETTINGS.cubeColors;
  const [U, R, F, , L, B] = c; // the bottom is never seen; plain plastic there also stops it showing through corner seams
  const slab = (rows: 1 | 2, top: string | null, bottom: string | null) => (
    <>
      <Face cls="cl-f" color={F} rows={rows} />
      <Face cls="cl-b" color={B} rows={rows} />
      <Face cls="cl-r" color={R} rows={rows} />
      <Face cls="cl-l" color={L} rows={rows} />
      <Face cls="cl-u" color={top} rows={3} />
      <Face cls="cl-d" color={bottom} rows={3} />
    </>
  );
  return (
    <div className={`cl ${className}`} style={{ "--s": `${size}px` } as CSSProperties} role="img" aria-label="Loading">
      <div className="cl-cube">
        <div className="cl-slab cl-top">{slab(1, U, null)}</div>
        <div className="cl-slab cl-bot">{slab(2, null, null)}</div>
      </div>
    </div>
  );
}

/** One face: a grid of stickers on black plastic, or plain plastic for the inside faces. */
function Face({ cls, color, rows }: { cls: string; color: string | null; rows: number }) {
  return (
    <div className={`cl-face ${cls}`} style={{ gridTemplateRows: `repeat(${rows}, 1fr)` }}>
      {color && Array.from({ length: rows * 3 }, (_, i) => <i key={i} style={{ background: color }} />)}
    </div>
  );
}

/** Loader with a caption, centred in its area. */
export function Loader({ label, size = 40, className = "" }: { label?: ReactNode; size?: number; className?: string }) {
  return (
    <div className={`flex flex-col items-center justify-center gap-4 py-10 text-[13px] text-muted ${className}`}>
      <CubeLoader size={size} />
      {label && <div>{label}</div>}
    </div>
  );
}

/** Small loader next to a line of text. */
export function InlineLoader({ label, size = 16 }: { label: ReactNode; size?: number }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-muted">
      <CubeLoader size={size} />
      <span>{label}</span>
    </span>
  );
}
