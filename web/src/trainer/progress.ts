import { useEffect, useMemo, useState } from "react";
import { api, type TrainerResult } from "../lib/api";
import { useKVValue } from "../lib/store";
import { recordActivity } from "../lib/activity";

export type Status = "unknown" | "learning" | "learned";
export interface CaseProgress {
  status?: Status;
  alg?: string; // chosen default alg (may be custom)
  custom?: string[]; // user-added algs
  note?: string; // personal notes (fingertricks, recognition)
}

export function useCaseProgress(setId: string) {
  return useKVValue<Record<string, CaseProgress>>(`algs:${setId}`, {});
}

export function useSelection(setId: string) {
  return useKVValue<string[]>(`sel:${setId}`, []);
}

export interface CaseStats {
  count: number;
  best: number;
  avg: number; // mean of last 12
  last: number;
}

export function useResults(setId: string) {
  const [results, setResults] = useState<TrainerResult[]>([]);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    api.get<TrainerResult[]>(`/trainer/results?set=${encodeURIComponent(setId)}`).then((r) => {
      setResults(r);
      setLoaded(true);
    });
  }, [setId]);
  const stats = useMemo(() => {
    const by: Record<string, number[]> = {};
    for (const r of results) (by[r.case_id] ??= []).push(r.time_ms);
    const out: Record<string, CaseStats> = {};
    for (const [k, t] of Object.entries(by)) {
      const recent = t.slice(-12);
      out[k] = { count: t.length, best: Math.min(...t), avg: recent.reduce((a, b) => a + b, 0) / recent.length, last: t[t.length - 1] };
    }
    return out;
  }, [results]);
  const add = async (case_id: string, time_ms: number, mode: string) => {
    recordActivity("practice", 1);
    const r = await api.post<TrainerResult>("/trainer/results", { set_id: setId, case_id, time_ms, mode });
    setResults((x) => [...x, r]);
    return r;
  };
  const remove = async (id: number) => {
    await api.del(`/trainer/results/${id}`);
    setResults((x) => x.filter((r) => r.id !== id));
  };
  const clear = async () => {
    await api.del(`/trainer/results?set=${encodeURIComponent(setId)}`);
    setResults([]);
  };
  return { results, stats, loaded, add, remove, clear };
}

export function defaultAlg(c: { algs: string[] }, p?: CaseProgress) {
  return p?.alg || c.algs[0];
}
