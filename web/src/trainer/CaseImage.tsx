import { memo, useMemo } from "react";
import { LLView, IsoCube } from "../cube/render";
import { type AlgCase, type AlgSet, caseState, caseCubie, pllArrows, f2lMask } from "./sets";
import { useSettings } from "../lib/store";

export default memo(function CaseImage({ set, c, size = 88 }: { set: AlgSet; c: AlgCase; size?: number }) {
  const [settings] = useSettings();
  const state = useMemo(() => caseState(set, c), [set, c]);
  const arrows = useMemo(() => (set.id === "pll" ? pllArrows(caseCubie(set, c)) : undefined), [set, c]);
  // F2L shown white-cross-on-bottom (z2 from standard): frame faces U R F D L B take colors D L F U R B
  if (set.view === "f2l") return <IsoCube state={state} size={size} mask={f2lMask(state)} colors={[3, 4, 2, 0, 1, 5].map((f) => settings.cubeColors[f])} />;
  return <LLView state={state} size={size} mode={set.view === "oll" ? "oll" : "full"} arrows={arrows} colors={settings.cubeColors} />;
});
