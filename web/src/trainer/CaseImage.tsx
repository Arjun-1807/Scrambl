import { memo, useMemo } from "react";
import { LLView, IsoCube } from "../cube/render";
import { type AlgCase, type AlgSet, caseState, caseCubie, pllArrows, f2lMask } from "./sets";
import { useSettings } from "../lib/store";

export default memo(function CaseImage({ set, c, size = 88 }: { set: AlgSet; c: AlgCase; size?: number }) {
  const [settings] = useSettings();
  const state = useMemo(() => caseState(set, c), [set, c]);
  const arrows = useMemo(() => (set.id === "pll" ? pllArrows(caseCubie(set, c)) : undefined), [set, c]);
  if (set.view === "f2l") return <IsoCube state={state} size={size} mask={f2lMask(state)} colors={settings.cubeColors} />;
  return <LLView state={state} size={size} mode={set.view === "oll" ? "oll" : "full"} arrows={arrows} colors={settings.cubeColors} />;
});
