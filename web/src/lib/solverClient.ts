import type { Cubie } from "../cube/cube.ts";
import type { SolveOptions } from "../cube/f2lsolver.ts";

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (v: any) => void; reject: (e: any) => void }>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL("../workers/solver.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error) p.reject(new Error(e.data.error));
      else p.resolve(e.data.result);
    };
  }
  return worker;
}

function call<T>(type: string, payload?: unknown): Promise<T> {
  const id = ++seq;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve, reject });
    getWorker().postMessage({ id, type, payload });
  });
}

let warmCross: Promise<unknown> | null = null;
let warmF2L: Promise<unknown> | null = null;
export const solver = {
  warmupCross: () => (warmCross ??= call("warmup", { big: false, slots: [] })),
  warmupF2L: () => (warmF2L ??= call("warmup", { big: true, slots: [0] })),
  crossState: (n: number) => call<Cubie>("crossState", { n }),
  crossCounts: () => call<number[]>("crossCounts"),
  f2lState: (o: { slot: number; otherSlots: "solved" | "random"; pieces: "top" | "anywhere" }) => call<Cubie>("f2lState", o),
  solve: (cubie: Cubie, opts: SolveOptions) => call<{ solutions: string[]; optimal: number }>("solve", { cubie, opts }),
  crossDistance: (cubie: Cubie) => call<number>("crossDistance", { cubie }),
};
