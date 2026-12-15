import { useState } from "react";
import { invertAlg, solved } from "../cube/cube";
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
    case "node":
      return <>{v.node}</>;
  }
}
