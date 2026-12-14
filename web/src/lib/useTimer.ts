import { buzz, swipeDir, type SwipeDir } from "./gestures";
import { useCallback, useEffect, useRef, useState } from "react";

export type TimerPhase = "idle" | "inspect" | "holding" | "ready" | "running" | "stopped";

export interface TimerResult {
  time_ms: number;
  penalty: number; // 0 | 2000 | -1
}

interface Options {
  inspection: boolean;
  inspectionVoice: boolean;
  holdDelay: number;
  enabled: boolean; // false while modals/inputs are active
  onStop: (r: TimerResult) => void;
  onStart?: () => void;
  onCancel?: () => void;
  /** element that receives touch input; keyboard is global */
  touchTarget?: React.RefObject<HTMLElement | null>;
  /** finger swipe on the touch target while the timer isn't running */
  onSwipe?: (dir: SwipeDir) => void;
}

function speak(text: string) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.1;
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch {
    /* no voice support */
  }
}

/**
 * Stackmat-like timer: hold (space / touch) until ready, release to start, any key stops.
 * With inspection: tap to start 15s inspection, then hold/release as normal (WCA +2 after 15s, DNF after 17s).
 */
export function useTimer(opts: Options) {
  const [phase, setPhase] = useState<TimerPhase>("idle");
  const [elapsed, setElapsed] = useState(0);
  const [inspectLeft, setInspectLeft] = useState(15);
  const phaseRef = useRef<TimerPhase>("idle");
  const startRef = useRef(0);
  const inspectStartRef = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const raf = useRef(0);
  const holdingFrom = useRef<TimerPhase>("idle");
  const keyDownAfterStop = useRef(false);
  const spoken = useRef({ 8: false, 12: false });
  const o = useRef(opts);
  o.current = opts;

  const go = (p: TimerPhase) => {
    phaseRef.current = p;
    setPhase(p);
  };

  const inspectionPenalty = () => {
    if (!o.current.inspection || !inspectStartRef.current) return 0;
    const t = (performance.now() - inspectStartRef.current) / 1000;
    if (t > 17) return -1;
    if (t > 15) return 2000;
    return 0;
  };

  const tick = useCallback(() => {
    const p = phaseRef.current;
    if (p === "running") setElapsed(performance.now() - startRef.current);
    if (p === "inspect" || ((p === "holding" || p === "ready") && holdingFrom.current === "inspect")) {
      const t = (performance.now() - inspectStartRef.current) / 1000;
      setInspectLeft(15 - t);
      if (o.current.inspectionVoice) {
        if (t >= 8 && !spoken.current[8]) {
          spoken.current[8] = true;
          speak("Eight seconds");
        }
        if (t >= 12 && !spoken.current[12]) {
          spoken.current[12] = true;
          speak("Twelve seconds");
        }
      }
    }
    raf.current = requestAnimationFrame(tick);
  }, []);

  useEffect(() => {
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [tick]);

  const stop = useCallback(() => {
    const t = Math.round(performance.now() - startRef.current);
    setElapsed(t);
    go("stopped");
    const pen = penaltyRef.current;
    o.current.onStop({ time_ms: t, penalty: pen });
  }, []);
  const penaltyRef = useRef(0);

  const press = useCallback(() => {
    const p = phaseRef.current;
    if (p === "running") {
      stop();
      keyDownAfterStop.current = true;
      return;
    }
    if (p === "idle" || p === "stopped") {
      if (o.current.inspection) return; // inspection starts on release
      holdingFrom.current = p;
      go("holding");
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => phaseRef.current === "holding" && go("ready"), o.current.holdDelay);
    } else if (p === "inspect") {
      holdingFrom.current = "inspect";
      go("holding");
      clearTimeout(holdTimer.current);
      holdTimer.current = setTimeout(() => phaseRef.current === "holding" && go("ready"), o.current.holdDelay);
    }
  }, [stop]);

  const release = useCallback(() => {
    const p = phaseRef.current;
    if (keyDownAfterStop.current) {
      keyDownAfterStop.current = false;
      return;
    }
    if ((p === "idle" || p === "stopped") && o.current.inspection) {
      inspectStartRef.current = performance.now();
      spoken.current = { 8: false, 12: false };
      setInspectLeft(15);
      go("inspect");
      return;
    }
    if (p === "holding") {
      clearTimeout(holdTimer.current);
      go(holdingFrom.current === "inspect" ? "inspect" : holdingFrom.current);
    } else if (p === "ready") {
      penaltyRef.current = inspectionPenalty();
      startRef.current = performance.now();
      setElapsed(0);
      go("running");
      o.current.onStart?.();
    }
  }, []);

  const cancel = useCallback(() => {
    clearTimeout(holdTimer.current);
    if (phaseRef.current !== "idle" && phaseRef.current !== "stopped") {
      go("idle");
      setElapsed(0);
      inspectStartRef.current = 0;
      o.current.onCancel?.();
    }
  }, []);

  useEffect(() => {
    const isTyping = (e: Event) => {
      const t = e.target as HTMLElement | null;
      return !!t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable);
    };
    const down = (e: KeyboardEvent) => {
      if (!o.current.enabled || isTyping(e)) return;
      if (phaseRef.current === "running") {
        e.preventDefault();
        press();
        return;
      }
      if (e.key === "Escape") return cancel();
      if (e.code === "Space") {
        e.preventDefault();
        if (!e.repeat) press();
      }
    };
    const up = (e: KeyboardEvent) => {
      if (!o.current.enabled || isTyping(e)) return;
      if (e.code === "Space" || keyDownAfterStop.current) {
        e.preventDefault();
        release();
      }
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [press, release, cancel]);

  // Touch: hold to arm, release to start, touch to stop. A finger that moves (while not
  // running) is a swipe instead: the hold is dropped and onSwipe gets the direction.
  useEffect(() => {
    const el = opts.touchTarget?.current;
    if (!el) return;
    const skip = (e: TouchEvent) => !o.current.enabled || !!(e.target as HTMLElement).closest("button, a, input, select, textarea, [data-no-gesture]");
    let start: { x: number; y: number; t: number } | null = null;
    let swiping = false;
    const ts = (e: TouchEvent) => {
      if (skip(e)) return;
      e.preventDefault();
      if (e.touches.length > 1) return;
      const t = e.touches[0];
      start = { x: t.clientX, y: t.clientY, t: performance.now() };
      swiping = false;
      press();
    };
    const tm = (e: TouchEvent) => {
      if (!start || swiping || phaseRef.current === "running") return;
      const t = e.touches[0];
      if (Math.hypot(t.clientX - start.x, t.clientY - start.y) > 24) {
        swiping = true;
        // drop the hold without starting anything
        clearTimeout(holdTimer.current);
        if (phaseRef.current === "holding" || phaseRef.current === "ready") go(holdingFrom.current === "inspect" ? "inspect" : holdingFrom.current);
      }
    };
    const te = (e: TouchEvent) => {
      if (skip(e)) return;
      e.preventDefault();
      if (swiping && start) {
        const t = e.changedTouches[0];
        const dir = swipeDir(t.clientX - start.x, t.clientY - start.y, performance.now() - start.t, 40);
        start = null;
        swiping = false;
        if (dir) o.current.onSwipe?.(dir);
        return;
      }
      start = null;
      release();
    };
    el.addEventListener("touchstart", ts, { passive: false });
    el.addEventListener("touchmove", tm, { passive: true });
    el.addEventListener("touchend", te, { passive: false });
    el.addEventListener("touchcancel", te, { passive: false });
    return () => {
      el.removeEventListener("touchstart", ts);
      el.removeEventListener("touchmove", tm);
      el.removeEventListener("touchend", te);
      el.removeEventListener("touchcancel", te);
    };
  }, [opts.touchTarget, press, release]);

  // haptic ticks: when the timer turns green and when it stops
  useEffect(() => {
    if (phase === "ready" || phase === "stopped") buzz(phase === "ready" ? 15 : 25);
  }, [phase]);

  return { phase, elapsed, inspectLeft, cancel, reset: () => go("idle") };
}
