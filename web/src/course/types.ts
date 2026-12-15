import type { ReactNode } from "react";
import type { State } from "../cube/cube";

/** What a step shows above its text. */
export type Visual =
  | { kind: "move"; alg: string; setup?: string } // 3D, white on top, green in front, with replay
  | { kind: "ll3d"; alg: string } // 3D, yellow on top: plays `alg` from the case it solves
  | { kind: "case"; state: State; alg: string; mode?: "oll" | "full"; arrows?: boolean } // 2D top view, 3D on request
  | { kind: "ll"; state: State; mode?: "oll" | "full"; arrows?: boolean } // 2D top view only
  | { kind: "f2l"; alg: string } // 2D front-right slot, 3D on request
  | { kind: "pieces"; which: "centres" | "edges" | "corners" }
  | { kind: "cross" } // the white cross seen from above
  | { kind: "iso"; setup?: string; show?: string[] } // still 3D picture after `setup`; `show` = slots to keep in colour (UF, UFR, centres, cross, …)
  | { kind: "opposites" } // the three pairs of opposite colours
  | { kind: "faces" } // unfolded cube with the face letters
  | { kind: "node"; node: ReactNode };

/** An answer: text, or a picture with an optional caption. In authored steps the FIRST option is correct. */
export type Opt = string | { label?: string; visual: Visual; key: string };

export type Step =
  | { t: "learn"; title: string; body: ReactNode; visual?: Visual }
  | { t: "choice"; q: ReactNode; visual?: Visual; opts: Opt[]; why?: ReactNode; mono?: boolean }
  | { t: "cube"; title: string; body: ReactNode; visual?: Visual; done?: string; link?: { to: string; label: string } };

export interface Lesson {
  id: string;
  title: string;
  /** Built fresh each time, so quizzes pick new cases on a retry. */
  steps: () => Step[];
}

export interface Unit {
  id: string;
  title: string;
  blurb: string;
  lessons: Lesson[];
  /** Questions for "Test out" and the placement check. */
  test?: () => Step[];
  reference?: { to: string; label: string };
}
