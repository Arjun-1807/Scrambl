import { Link } from "react-router-dom";
import type { ReactNode } from "react";
import { T_PERM, Y_MOD } from "./exec";
import { M2_PARITY } from "./plan";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card p-5 flex flex-col gap-2 text-sm leading-relaxed text-muted">
      <h2 className="text-lg font-semibold text-text">{title}</h2>
      {children}
    </section>
  );
}
const B = ({ children }: { children: ReactNode }) => <b className="text-text">{children}</b>;
const M = ({ children }: { children: ReactNode }) => <span className="font-mono text-text">{children}</span>;

export default function LearnPage() {
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Section title="1. The idea">
        <p>
          Blindfolded solving has two phases: <B>memo</B> (look at the cube and turn it into a list of letters) and <B>execution</B> (blindfolded, solve one or two pieces at a time from that list). Every sticker gets a letter (see the <Link className="text-accent" to="/bld/scheme">letter scheme</Link> tab, Speffz by default).
        </p>
        <p>
          You always move a piece from a fixed spot, the <B>buffer</B>, to where it belongs. The sticker that ends up in the buffer tells you the next target. Write down the letter of where it goes, and repeat until the buffer piece comes home. If pieces remain unsolved, start a new cycle (<B>cycle break</B>) by shooting to any unsolved piece.
        </p>
      </Section>

      <Section title="2. Tracing, step by step">
        <ol className="list-decimal pl-5 flex flex-col gap-1">
          <li>Hold the cube white top, green front. Do edges first.</li>
          <li>Look at the buffer sticker (OP: UR, M2: DF, 3-style: UF). Which sticker position does that color pair belong to? Write that letter.</li>
          <li>Look at the piece in that position; the sticker in the same spot tells you the next letter. Continue.</li>
          <li>When the cycle returns to the buffer piece and pieces are still unsolved, pick an unsolved piece (cycle break), write its letter, and continue until you come back to that piece's other sticker.</li>
          <li>Pieces solved in the right place but flipped/twisted show up as two (corners: two different) letters on the same piece.</li>
          <li>Count the edge letters. Odd = <B>parity</B>.</li>
          <li>Then trace corners the same way.</li>
        </ol>
        <p>
          The <Link className="text-accent" to="/bld">memo trainer</Link> checks your letters and shows every step.
        </p>
      </Section>

      <Section title="3. Beginner: Old Pochmann (OP)">
        <p>
          Solves one piece per alg. <B>Edges</B>: buffer UR. Use setup moves to bring the target to UL without touching UR, UFR or UBR, then do the T-perm <M>{T_PERM}</M>, then undo the setup.
        </p>
        <p>
          <B>Corners</B>: buffer UBL. Bring the target to RDF without touching UBL, UL or UB, then do <M>{Y_MOD}</M>, then undo.
        </p>
        <p>
          <B>Parity</B>: with an odd number of edges, the T-perms leave UFR and UBR swapped. Just swap those two corners' letters in your corner memo (the memo trainer does it automatically). No extra alg needed.
        </p>
      </Section>

      <Section title="4. Intermediate: M2 edges + OP corners">
        <p>
          Buffer DF, helper UB. Each edge: setup that brings the target to UB (never touching the M-slice), <M>M2</M>, undo. Short and fast. There are only 22 cases to know, see <Link className="text-accent" to="/bld/algs">Algorithms</Link>.
        </p>
        <p>
          Special cases: targets on the M-slice (UF, FU, DB, BD) have their own algs, and when they are the <B>second</B> letter of a pair you use the alg of the opposite one, because the M-slice is upside down after an odd number of M2s.
        </p>
        <p>
          <B>Parity</B>: odd edges, so finish with <M>{M2_PARITY}</M> before doing corners (traced after edges).
        </p>
      </Section>

      <Section title="5. Advanced: 3-Style">
        <p>
          Buffers UF / UFR. Each <B>pair</B> of letters is one commutator, a 3-cycle like <M>[R U R', D]</M> = R U R' D R U' R' D'. Corners have 378 pairs and edges 440; all are in the Algorithms tab with a drill that tracks your slowest pairs.
        </p>
        <p>
          A commutator <M>[A, B]</M> = A B A' B': A is usually an <B>interchange</B> (swaps two targets in one layer) and B an <B>insertion</B> (3 moves taking a piece in and out). <M>[S: X]</M> = S X S' wraps it in setup moves. Learn by first letter: all pairs starting with one letter share ideas.
        </p>
        <p>
          <B>Parity</B>: an odd edge count leaves one target. Swap UF with it using the parity alg shown in the memo trainer; it also swaps two corners, already accounted for in the corner memo.
        </p>
      </Section>

      <Section title="6. Memorising the letters">
        <ul className="list-disc pl-5 flex flex-col gap-1">
          <li>
            <B>Letter pairs → images</B>: every pair (AB, CK, …) becomes a word you can picture ("able", "cake"). Choose yours in <Link className="text-accent" to="/bld/pairs">Letter pairs</Link> and drill them with the flashcards until they're instant.
          </li>
          <li>
            <B>Story</B>: link the images into a short, weird, vivid story. Corners often get their own story, or are memorised visually.
          </li>
          <li>
            <B>Journey / memory palace</B>: place each image at a fixed spot along a route you know (front door, hallway, kitchen…). Great for multi-blind.
          </li>
          <li>
            <B>Audio (sounds)</B>: say each pair as a one-syllable sound and repeat the "chant" in your head, popular for edges because it's fast. Every pair has a default sound made from its letters (AF → "af", BD → "bud") that you can change.
          </li>
          <li>
            Memo the part you execute last (corners) first, or repeat the edges right before you start so they're fresh.
          </li>
        </ul>
      </Section>

      <Section title="7. A practice plan">
        <ol className="list-decimal pl-5 flex flex-col gap-1">
          <li>Learn the letter scheme with the sticker quiz until it takes about 1 second per sticker.</li>
          <li>Learn OP setups; solve sighted from your memo (eyes open) to check the tracing.</li>
          <li>Do full solves in the memo trainer. Mark DNFs and compare your memo with the shown one.</li>
          <li>Pick letter-pair images and drill them daily (the flashcards schedule reviews for you).</li>
          <li>Switch edges to M2, then later move corners and edges to 3-style one first letter at a time.</li>
        </ol>
      </Section>
    </div>
  );
}
