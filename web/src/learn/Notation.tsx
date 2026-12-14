import { useState } from "react";
import CubePlayer from "./CubePlayer";

const GROUPS: { title: string; text: string; moves: string[] }[] = [
  {
    title: "Face turns",
    text: "Each letter is a face: U (up), D (down), R (right), L (left), F (front), B (back). A plain letter means turn that face a quarter turn clockwise, as if you were looking straight at that face.",
    moves: ["U", "D", "R", "L", "F", "B"],
  },
  {
    title: "Prime (') = counterclockwise",
    text: "An apostrophe, read \"prime\", turns the face the other way.",
    moves: ["U'", "D'", "R'", "L'", "F'", "B'"],
  },
  {
    title: "2 = half turn",
    text: "A 2 means turn the face twice (180°). The direction doesn't change the result, so pick whichever is easier for your fingers.",
    moves: ["U2", "D2", "R2", "L2", "F2", "B2"],
  },
  {
    title: "Wide moves",
    text: "Lowercase letters (or a w, like Rw) turn the face together with the middle layer next to it: two layers at once.",
    moves: ["r", "l", "u", "d", "f", "b"],
  },
  {
    title: "Slice moves",
    text: "M, E and S turn only a middle layer. M turns like L, E turns like D, S turns like F. Memory trick: M is closest to L in the alphabet, E to D, and S to F.",
    moves: ["M", "M'", "E", "S"],
  },
  {
    title: "Rotations",
    text: "x, y and z turn the whole cube in your hands. x turns like R, y like U, z like F. Memory trick: x is closer to R than to L in the alphabet, and so on.",
    moves: ["x", "x'", "y", "y'", "z", "z2"],
  },
];

export default function Notation() {
  const [mv, setMv] = useState("R");
  const [nonce, setNonce] = useState(0);
  const play = (m: string) => {
    setMv(m);
    setNonce((n) => n + 1);
  };
  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-4 items-start">
      <div className="flex flex-col gap-3">
        <div className="card p-4 text-sm text-muted">
          Algorithms are written as a list of moves read left to right. Hold the cube still (same face in front) unless the alg contains a rotation. Click any move to watch it.
        </div>
        {GROUPS.map((g) => (
          <div key={g.title} className="card p-4 flex flex-col gap-2">
            <div className="font-semibold">{g.title}</div>
            <div className="text-sm text-muted">{g.text}</div>
            <div className="flex flex-wrap gap-1.5">
              {g.moves.map((m) => (
                <button key={m} className={`btn btn-sm font-mono !min-w-12 ${mv === m ? "btn-primary" : ""}`} onClick={() => play(m)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        ))}
        <div className="card p-4 text-sm text-muted">
          Brackets just group moves to make them easier to read, e.g. <span className="font-mono text-text">(R U R' U')</span>. A number after a bracket repeats it: <span className="font-mono text-text">(R U R' U')3</span> means do it three times.
        </div>
      </div>
      <div className="card p-4 flex flex-col items-center gap-3 lg:sticky lg:top-4">
        <CubePlayer setup="" alg={mv} nonce={nonce} size={240} tempo={0.8} />
        <div className="font-mono text-3xl font-bold">{mv}</div>
        <button className="btn btn-sm" onClick={() => setNonce((n) => n + 1)}>
          ↺ Replay
        </button>
        <div className="text-xs text-muted text-center">The cube is shown with white on top and green in front.</div>
      </div>
    </div>
  );
}
