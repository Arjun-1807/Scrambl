import { useEffect, useRef } from "react";

export type SwipeDir = "left" | "right" | "up" | "down";

/** true on phones/tablets (finger as the main pointer) */
export const isTouchDevice = () => typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

/** short vibration where supported (Android); silently does nothing elsewhere (iOS) */
export function buzz(ms = 12) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* ignore */
  }
}

const INTERACTIVE = "button, a, input, select, textarea, label, [role=switch], [data-no-gesture]";

/** classify a finished touch movement; null if it was too short or not clearly one direction */
export function swipeDir(dx: number, dy: number, dtMs: number, min = 50): SwipeDir | null {
  const ax = Math.abs(dx),
    ay = Math.abs(dy);
  if (dtMs > 800 || Math.max(ax, ay) < min) return null;
  if (ax > ay * 1.5) return dx < 0 ? "left" : "right";
  if (ay > ax * 1.5) return dy < 0 ? "up" : "down";
  return null;
}

interface GestureOpts {
  onTap?: () => void;
  onSwipe?: (dir: SwipeDir) => void;
  /** set false to switch the gestures off (e.g. while a modal is open) */
  enabled?: boolean;
}

/**
 * Finger taps and swipes on an element (touch only: mouse clicks are untouched).
 * Taps on buttons, links and inputs inside the element are ignored, so they keep working.
 * Give the element `touch-action: pan-y` (class `touch-pan-y`) when it should still scroll vertically.
 */
export function useGestures(ref: React.RefObject<HTMLElement | null>, opts: GestureOpts) {
  const o = useRef(opts);
  o.current = opts;
  const attached = useRef<{ el: HTMLElement; off: () => void } | null>(null);
  // runs after every render: (re)attach when the element appears, changes or goes away
  useEffect(() => {
    const el = ref.current;
    if (attached.current?.el === el) return;
    attached.current?.off();
    attached.current = el ? { el, off: listen(el, o) } : null;
  });
  useEffect(
    () => () => {
      attached.current?.off();
      attached.current = null;
    },
    [],
  );
}

function listen(el: HTMLElement, o: { current: GestureOpts }) {
  let start: { x: number; y: number; t: number; id: number } | null = null;
  const down = (e: PointerEvent) => {
    if (e.pointerType !== "touch" || o.current.enabled === false || !e.isPrimary) return;
    if ((e.target as HTMLElement).closest(INTERACTIVE)) return;
    start = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
  };
  const up = (e: PointerEvent) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x,
      dy = e.clientY - start.y,
      dt = performance.now() - start.t;
    start = null;
    const dir = swipeDir(dx, dy, dt);
    if (dir) o.current.onSwipe?.(dir);
    else if (Math.hypot(dx, dy) < 10 && dt < 400) o.current.onTap?.();
  };
  const cancel = () => (start = null);
  el.addEventListener("pointerdown", down);
  el.addEventListener("pointerup", up);
  el.addEventListener("pointercancel", cancel);
  return () => {
    el.removeEventListener("pointerdown", down);
    el.removeEventListener("pointerup", up);
    el.removeEventListener("pointercancel", cancel);
  };
}
