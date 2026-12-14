import { useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { applyAlg, solved, CORNER_FACELETS, EDGE_FACELETS } from "../cube/cube.ts";
import { IsoCube } from "../cube/render";
import { useSettings } from "../lib/store";
import FingertrickPanel from "../trainer/FingertrickPanel";
import { ALGS } from "./beginner";

const CENTERS = [4, 13, 22, 31, 40, 49];
const piecesStickers = (corners: number[], edges: number[]) => [...corners.flatMap((k) => CORNER_FACELETS[k]), ...edges.flatMap((k) => EDGE_FACELETS[k])];

/** Stickers (by home position) shown in each stage's goal picture. */
const SHOW: Record<number, number[]> = (() => {
  const s1 = [...CENTERS, ...piecesStickers([], [0, 1, 2, 3])];
  const s2 = [...s1, ...piecesStickers([0, 1, 2, 3], [])];
  const s3 = [...s2, ...piecesStickers([], [8, 9, 10, 11])];
  const s4 = [...s3, ...[4, 5, 6, 7].map((k) => EDGE_FACELETS[k][0])];
  const s5 = [...s3, ...piecesStickers([], [4, 5, 6, 7])];
  const s6 = [...s5, ...[4, 5, 6, 7].map((k) => CORNER_FACELETS[k][0])];
  const all = Array.from({ length: 54 }, (_, i) => i);
  return { 1: s1, 2: s2, 3: s3, 4: s4, 5: s5, 6: s6, 7: all };
})();

function GoalImage({ stage, size = 120 }: { stage: number; size?: number }) {
  const [settings] = useSettings();
  const state = useMemo(() => (stage === 1 ? solved() : applyAlg(solved(), "z2")), [stage]);
  const show = new Set(SHOW[stage]);
  const mask = Array.from({ length: 54 }, (_, i) => show.has(state[i]));
  return <IsoCube state={state} size={size} mask={mask} colors={settings.cubeColors} />;
}

function Alg({ alg, name, tip }: { alg: string; name: string; tip?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-lg border border-line p-3 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-3">
        <span className="text-sm font-medium">{name}</span>
        <span className="font-mono text-accent">{alg}</span>
        <button className="btn btn-sm ml-auto" onClick={() => setOpen(!open)}>
          {open ? "Hide" : "▶ Show me"}
        </button>
      </div>
      {tip && <div className="text-xs text-muted">💡 {tip}</div>}
      {open && (
        <div className="fade-in">
          <FingertrickPanel alg={alg} />
        </div>
      )}
    </div>
  );
}

function Step({ n, title, goal, children, algs }: { n: number; title: string; goal: string; children: ReactNode; algs?: ReactNode }) {
  return (
    <section className="card p-5 flex flex-col gap-4" id={`step-${n}`}>
      <div className="flex gap-5 flex-col sm:flex-row">
        <div className="flex flex-col items-center gap-1 shrink-0">
          {n > 0 ? <GoalImage stage={n} /> : <div className="w-[120px] h-[120px] grid place-items-center text-5xl">✋</div>}
          <div className="text-[11px] text-muted text-center max-w-32">{goal}</div>
        </div>
        <div className="flex-1 flex flex-col gap-2">
          <div className="flex items-center gap-3">
            {n > 0 && <span className="w-7 h-7 rounded-full bg-accent/20 text-accent grid place-items-center text-sm font-bold">{n}</span>}
            <h2 className="text-lg font-semibold">{title}</h2>
            {n > 0 && (
              <Link to={`/learn/practice?step=${n}`} className="btn btn-sm ml-auto">
                Practice this step
              </Link>
            )}
          </div>
          <div className="text-sm text-muted leading-relaxed flex flex-col gap-2">{children}</div>
        </div>
      </div>
      {algs && <div className="flex flex-col gap-2">{algs}</div>}
    </section>
  );
}

const B = ({ children }: { children: ReactNode }) => <b className="text-text">{children}</b>;

export default function BeginnerGuide() {
  return (
    <div className="flex flex-col gap-4">
      <div className="card p-4 text-sm text-muted flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-64">
          The beginner method solves the cube layer by layer in 7 steps, using only a handful of short move sequences. Expect 2–4 minutes at first. Read a step, watch the moves with <B>▶ Show me</B>, then try it with <B>Step practice</B>, or follow a full scramble move by move in <B>Guided solve</B>.
        </div>
        <Link to="/learn/notation" className="btn btn-sm">
          Notation first
        </Link>
        <Link to="/learn/solve" className="btn btn-sm btn-primary">
          Guided solve
        </Link>
      </div>

      <Step n={0} title="Before you start: the 4-move sequence" goal="Your most-used tool">
        <p>
          Almost every step uses one short sequence: <B>R U R' U'</B> (right side up, top to the left, right side down, top back). Its mirror for the left hand is <B>L' U' L U</B>. Do each one over and over until your hands do it without thinking: six repetitions bring the cube back to where it started.
        </p>
      </Step>
      <Alg alg={ALGS.fourMoves} name="4-moves (right)" tip="Right hand only: wrist up, index finger pushes the top, wrist down, left index pushes the top back." />
      <Alg alg={ALGS.leftFourMoves} name="4-moves (left)" tip="The exact mirror image, led by the left hand." />

      <Step n={1} title="White cross" goal="White edges around the white centre, sides matching">
        <p>
          Hold the cube with the <B>white centre on top</B>. You want the four edges with white (each has one other colour) placed around it, each one also matching the centre on its side.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>White edge in the bottom, white facing down:</B> turn the bottom layer until the edge sits under the centre of its other colour, then turn that face twice. It lands on top in the right place.
          </li>
          <li>
            <B>White facing sideways in the bottom:</B> do the same. It arrives on top flipped (white facing out); fix it with <B>F' U L' U'</B> holding it in front.
          </li>
          <li>
            <B>White edge in the middle layer:</B> turn that side so the edge drops to the bottom, turn the bottom once, and turn the side back. Then use the first rule.
          </li>
          <li>
            <B>White edge on top but in the wrong spot:</B> turn its face twice to send it to the bottom, then bring it back up correctly.
          </li>
        </ul>
        <p>Always check both colours of each edge, not only the white.</p>
      </Step>
      <Alg alg="F' U L' U'" name="Flip an edge on top" tip="With the flipped edge in front: front anticlockwise, top to the left, left side up, top back." />

      <Step n={2} title="First layer corners" goal="White face done, and the ring of colours around it">
        <p>
          Flip the cube so the <B>white cross is on the bottom</B>. Find a corner in the top layer with white on it. Its other two colours tell you where it goes: between those two centres.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>Turn the top so the corner sits right above its spot, and hold the cube so that spot is at the <B>front-right</B>.</li>
          <li>
            Repeat <B>R U R' U'</B> until the corner drops in correctly (1, 3 or 5 times).
          </li>
          <li>A white corner stuck in the bottom in the wrong spot: hold it at front-right and do R U R' U' once to lift it to the top.</li>
        </ul>
      </Step>

      <Step n={3} title="Second layer edges" goal="First two layers solved">
        <p>
          Find an edge in the top layer that has <B>no yellow</B>. Turn the top until its side colour matches the centre below it, and look at that face.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            Top colour matches the <B>right</B> centre: turn the top away (U), do the right 4-moves, turn the cube to face the right side (y), do the left 4-moves.
          </li>
          <li>
            Top colour matches the <B>left</B> centre: the mirror: U', left 4-moves, turn the cube to the left side (y'), right 4-moves.
          </li>
          <li>An edge stuck in the wrong slot of the middle layer: hold it at front-right and insert any top edge there to push it out.</li>
        </ul>
      </Step>
      <Alg alg={ALGS.secondRight} name="Edge goes right" tip="Away, 4-moves, rotate toward where the edge went, mirror 4-moves." />
      <Alg alg={ALGS.secondLeft} name="Edge goes left" tip="Exact mirror of the right case." />

      <Step n={4} title="Yellow cross" goal="Yellow cross on top (corners don't matter yet)">
        <p>
          Look only at the <B>edges</B> on top (ignore corners). You'll see a dot, an L shape, a line or the full cross.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>Line</B>: hold it left-to-right and do <B>F R U R' U' F'</B>: front, the 4-moves, front back.
          </li>
          <li>
            <B>L shape</B>: hold it pointing to the back and left, then the same moves turn it into a line.
          </li>
          <li>
            <B>Dot</B>: do the moves once from any side to get an L.
          </li>
        </ul>
        <p>If exactly 1 or 3 edges show yellow, the cube was put together wrong (it can't be solved by turning).</p>
      </Step>
      <Alg alg={ALGS.yellowCross} name="Yellow cross" tip="F, then the 4-moves, then F'." />

      <Step n={5} title="Match the yellow edges" goal="Cross edges match the side centres">
        <p>
          Turn the top until <B>two</B> cross edges match the side colours (if all four match, you're done with this step).
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            Matching edges <B>next to each other</B>: hold them at the back and right, do <B>R U R' U R U2 R'</B>, then turn the top to line everything up.
          </li>
          <li>Matching edges <B>opposite each other</B>: do the moves once from any side, then look again.</li>
        </ul>
      </Step>
      <Alg alg={ALGS.yellowEdges} name="Swap yellow edges (Sune)" tip="R U R', then U, then R U2 R': the first part of the 4-moves, done twice with a double turn at the end." />

      <Step n={6} title="Put the corners in place" goal="Each corner in its spot (may still be twisted)">
        <p>
          A corner is <B>in place</B> when its three colours are the same three as the centres around it, even if it's twisted. Check all four.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            Hold a corner that's in place at the <B>front-right</B> and do <B>U R U' L' U R' U' L</B>. Check again and repeat until all four are in place.
          </li>
          <li>No corner in place: do the moves once from anywhere, then one will be.</li>
        </ul>
      </Step>
      <Alg alg={ALGS.corners} name="Cycle three corners" tip="Top right, right up, top left, left up; then the same going down: top right, right down, top left, left down." />

      <Step n={7} title="Twist the last corners" goal="Solved!">
        <p>
          Turn the cube over so <B>yellow is on the bottom</B>. Look at the bottom front-right corner.
        </p>
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            Repeat <B>R U R' U'</B> until that corner shows yellow on the bottom (2 or 4 times).
          </li>
          <li>
            Turn <B>only the bottom layer</B> to bring the next twisted corner to the front-right, and repeat. Don't rotate the whole cube.
          </li>
          <li>When every corner is fixed, turn the bottom to finish the solve.</li>
        </ul>
        <p>
          The rest of the cube will look scrambled in the middle of this step. That's normal: it fixes itself when the last corner is done. The two classic mistakes are stopping the 4-moves halfway, and turning the whole cube instead of the bottom layer.
        </p>
      </Step>

      <div className="card p-4 text-sm text-muted">
        Solved it? Next: learn <Link className="text-accent" to="/trainer/fingertricks">fingertricks</Link> and then the 4-look last layer (2-look <Link className="text-accent" to="/trainer/oll">OLL</Link> and <Link className="text-accent" to="/trainer/pll">PLL</Link>). See the <Link className="text-accent" to="/learn/path">learning path</Link>.
      </div>
    </div>
  );
}
