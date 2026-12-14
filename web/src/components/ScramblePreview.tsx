import { useEffect, useMemo, useRef } from "react";
import { applyAlg, solved } from "../cube/cube.ts";
import { CubeNet } from "../cube/render";
import { EVENT_MAP } from "../lib/events";

/** Net for 3x3 scrambles (own renderer, custom colors); cubing.js 2D player for other puzzles. */
export default function ScramblePreview({ event, scramble, size = 16 }: { event: string; scramble: string; size?: number }) {
  const twisty = EVENT_MAP[event]?.twisty;
  const is333 = twisty === "3x3x3";
  const state = useMemo(() => {
    if (!is333) return null;
    try {
      return applyAlg(solved(), scramble);
    } catch {
      return null;
    }
  }, [is333, scramble]);

  if (is333 && state) return <CubeNet state={state} size={size} />;
  if (!twisty || !scramble) return <div className="text-muted text-xs p-4 text-center">No preview for this puzzle</div>;
  return <TwistyPreview puzzle={twisty} alg={scramble} />;
}

function TwistyPreview({ puzzle, alg }: { puzzle: string; alg: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const playerRef = useRef<any>(null);
  useEffect(() => {
    let cancelled = false;
    import("cubing/twisty").then(({ TwistyPlayer }) => {
      if (cancelled || !ref.current) return;
      if (!playerRef.current) {
        playerRef.current = new TwistyPlayer({
          puzzle: puzzle as any,
          visualization: "2D",
          background: "none",
          controlPanel: "none",
          hintFacelets: "none",
          experimentalSetupAlg: alg,
          alg: "",
        });
        ref.current.appendChild(playerRef.current);
      } else {
        playerRef.current.puzzle = puzzle;
        playerRef.current.experimentalSetupAlg = alg;
      }
    });
    return () => {
      cancelled = true;
    };
  }, [puzzle, alg]);
  useEffect(
    () => () => {
      playerRef.current?.remove();
      playerRef.current = null;
    },
    [],
  );
  return <div ref={ref} className="w-full h-44" />;
}
