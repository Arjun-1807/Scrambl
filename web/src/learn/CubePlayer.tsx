import { useEffect, useRef } from "react";

/**
 * 3D cube (cubing.js) that shows `setup` and animates `alg` whenever it changes.
 * `nonce` replays the same alg.
 */
export default function CubePlayer({ setup, alg, size = 220, tempo = 1, stickering, nonce = 0, controls = false }: { setup: string; alg: string; size?: number; tempo?: number; stickering?: string; nonce?: number; controls?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const player = useRef<any>(null);
  const ready = useRef<Promise<void> | null>(null);

  useEffect(() => {
    let cancelled = false;
    ready.current = import("cubing/twisty").then(({ TwistyPlayer }) => {
      if (cancelled || !ref.current || player.current) return;
      const p = new TwistyPlayer({
        puzzle: "3x3x3",
        background: "none",
        controlPanel: controls ? "bottom-row" : "none",
        hintFacelets: "none",
        backView: "none",
        experimentalSetupAlg: setup,
        alg: "",
        tempoScale: tempo,
        ...(stickering ? { experimentalStickering: stickering as any } : {}),
      });
      p.style.width = "100%";
      p.style.height = "100%";
      ref.current.appendChild(p);
      player.current = p;
    });
    return () => {
      cancelled = true;
      player.current?.remove();
      player.current = null;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let off = false;
    (ready.current ?? Promise.resolve()).then(() => {
      const p = player.current;
      if (!p || off) return;
      p.tempoScale = tempo;
      p.experimentalSetupAlg = setup;
      p.alg = alg;
      if (alg) {
        p.jumpToStart?.();
        p.play?.();
      }
    });
    return () => {
      off = true;
    };
  }, [setup, alg, tempo, nonce]);

  return <div ref={ref} style={{ width: size, height: size }} />;
}
