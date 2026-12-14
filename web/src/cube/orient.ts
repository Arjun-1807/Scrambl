// Whole-cube orientation helpers for trainers (cross color, slot rotation).
import { applyAlg, fromCubie, toCubie, invertAlg, type Cubie } from "./cube.ts";

export const CROSS_COLORS = [
  { id: 0, name: "White", rot: "z2" },
  { id: 3, name: "Yellow", rot: "" },
  { id: 2, name: "Green", rot: "x'" },
  { id: 5, name: "Blue", rot: "x" },
  { id: 1, name: "Red", rot: "z" },
  { id: 4, name: "Orange", rot: "z'" },
];

/** Cubie as seen after doing `rot` (cubie is in standard orientation). */
export function viewAfterRotation(c: Cubie, rot: string): Cubie {
  if (!rot) return c;
  return toCubie(applyAlg(fromCubie(c), rot));
}

/** Inverse of viewAfterRotation: cubie in the rotated frame -> standard orientation. */
export function standardFromRotated(c: Cubie, rot: string): Cubie {
  if (!rot) return c;
  return toCubie(applyAlg(fromCubie(c), invertAlg(rot)));
}

/** Rotation (y-axis) that brings a D-layer slot to the front-right. */
export const SLOT_ROT = ["", "y'", "y2", "y"]; // FR, FL, BL, BR
