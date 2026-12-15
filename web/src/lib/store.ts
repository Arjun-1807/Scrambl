import { create } from "zustand";
import { recordActivity } from "./activity";
import { api, type Session, type Solve, type User } from "./api";

// ---------------- auth ----------------
interface AuthState {
  user: User | null;
  ready: boolean;
  check: () => Promise<void>;
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, password: string, invite?: string) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuth = create<AuthState>((set) => ({
  user: null,
  ready: false,
  check: async () => {
    try {
      const u = await api.get<User>("/auth/me");
      set({ user: u, ready: true });
    } catch {
      set({ user: null, ready: true });
    }
  },
  login: async (username, password) => {
    const u = await api.post<User>("/auth/login", { username, password });
    set({ user: u });
  },
  register: async (username, password, invite) => {
    const u = await api.post<User>("/auth/register", { username, password, invite });
    set({ user: u });
  },
  logout: async () => {
    await api.post("/auth/logout");
    useData.getState().reset();
    useKV.getState().reset();
    set({ user: null });
  },
}));

// ---------------- generic per-user key/value data ----------------
interface KVState {
  data: Record<string, any>;
  loaded: boolean;
  load: () => Promise<void>;
  set: (key: string, value: any) => void;
  reset: () => void;
}
const pending = new Map<string, ReturnType<typeof setTimeout>>();

export const useKV = create<KVState>((set, get) => ({
  data: {},
  loaded: false,
  load: async () => {
    const data = await api.get<Record<string, any>>("/kv");
    set({ data, loaded: true });
  },
  set: (key, value) => {
    set({ data: { ...get().data, [key]: value } });
    clearTimeout(pending.get(key));
    pending.set(
      key,
      setTimeout(() => {
        pending.delete(key);
        api.put(`/kv/${encodeURIComponent(key)}`, { value: get().data[key] }).catch((e) => console.error(e));
      }, 600),
    );
  },
  reset: () => set({ data: {}, loaded: false }),
}));

export function useKVValue<T>(key: string, fallback: T): [T, (v: T | ((prev: T) => T)) => void] {
  const value = useKV((s) => (key in s.data ? (s.data[key] as T) : fallback));
  const setter = (v: T | ((prev: T) => T)) => {
    const cur = useKV.getState().data[key] ?? fallback;
    useKV.getState().set(key, typeof v === "function" ? (v as (p: T) => T)(cur) : v);
  };
  return [value, setter];
}

// ---------------- settings ----------------
export interface Settings {
  inspection: boolean;
  inspectionVoice: boolean;
  holdDelay: number;
  timerUpdate: "full" | "seconds" | "hidden";
  decimals: 2 | 3;
  entryMode: "timer" | "typing";
  accent: string; // legacy, themes set the accent now
  theme: ThemeId;
  showScrambleImage: boolean;
  scrambleFontSize: number;
  timerFontSize: number;
  focusMode: boolean; // hide UI while timing
  statSizes: number[];
  confirmDelete: boolean;
  cubeColors: string[]; // U R F D L B
  bldMethod: "op" | "m2" | "3style";
  showFingertricks: boolean;
  showTriggers: boolean;
  trainPick: "smart" | "realistic" | "uniform";
}

export type ThemeId = "dark" | "light" | "system";
export const THEMES: { id: ThemeId; name: string }[] = [
  { id: "dark", name: "Dark" },
  { id: "light", name: "Light" },
  { id: "system", name: "System" },
];
/** The theme actually drawn: "system" follows the device; anything unknown (older saved values) is dark. */
export function resolveTheme(t: string | undefined): "dark" | "light" {
  if (t === "light") return "light";
  if (t === "system") return typeof matchMedia !== "undefined" && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
  return "dark";
}

export const DEFAULT_SETTINGS: Settings = {
  inspection: false,
  inspectionVoice: true,
  holdDelay: 300,
  timerUpdate: "full",
  decimals: 2,
  entryMode: "timer",
  accent: "#8b5cf6",
  theme: "dark",
  showScrambleImage: true,
  scrambleFontSize: 22,
  timerFontSize: 120,
  focusMode: true,
  statSizes: [5, 12, 50, 100],
  confirmDelete: true,
  cubeColors: ["#ffffff", "#e53935", "#43a047", "#fdd835", "#fb8c00", "#1e63d6"],
  bldMethod: "m2",
  showFingertricks: false,
  showTriggers: false,
  trainPick: "smart",
};

export function useSettings(): [Settings, (patch: Partial<Settings>) => void] {
  const stored = useKV((s) => s.data.settings as Partial<Settings> | undefined);
  const settings = { ...DEFAULT_SETTINGS, ...(stored ?? {}) };
  const update = (patch: Partial<Settings>) => {
    const cur = { ...DEFAULT_SETTINGS, ...(useKV.getState().data.settings ?? {}) };
    useKV.getState().set("settings", { ...cur, ...patch });
  };
  return [settings, update];
}

export function getSettings(): Settings {
  return { ...DEFAULT_SETTINGS, ...(useKV.getState().data.settings ?? {}) };
}

// ---------------- sessions & solves ----------------
interface DataState {
  sessions: Session[];
  currentId: number | null;
  solves: Solve[];
  loading: boolean;
  loadSessions: () => Promise<void>;
  selectSession: (id: number) => Promise<void>;
  createSession: (name: string, puzzle: string) => Promise<Session>;
  updateSession: (id: number, patch: Partial<Pick<Session, "name" | "puzzle" | "sort_order">>) => Promise<void>;
  deleteSession: (id: number) => Promise<void>;
  addSolve: (s: Omit<Solve, "id" | "session_id" | "created_at" | "comment"> & { comment?: string; created_at?: number }) => Promise<void>;
  updateSolve: (id: number, patch: Partial<Pick<Solve, "penalty" | "comment" | "session_id">>) => Promise<void>;
  deleteSolve: (id: number) => Promise<void>;
  clearSession: () => Promise<void>;
  importSolves: (sessionId: number, solves: Partial<Solve>[]) => Promise<number>;
  reset: () => void;
}

let tempId = -1;

export const useData = create<DataState>((set, get) => ({
  sessions: [],
  currentId: null,
  solves: [],
  loading: false,
  loadSessions: async () => {
    const sessions = await api.get<Session[]>("/sessions");
    const saved = Number(localStorage.getItem("scrambl.session"));
    const cur = sessions.find((s) => s.id === saved) ?? sessions[0];
    set({ sessions });
    if (cur) await get().selectSession(cur.id);
  },
  selectSession: async (id) => {
    localStorage.setItem("scrambl.session", String(id));
    set({ currentId: id, loading: true });
    const solves = await api.get<Solve[]>(`/sessions/${id}/solves`);
    if (get().currentId === id) set({ solves, loading: false });
  },
  createSession: async (name, puzzle) => {
    const s = await api.post<Session>("/sessions", { name, puzzle });
    set({ sessions: [...get().sessions, s] });
    await get().selectSession(s.id);
    return s;
  },
  updateSession: async (id, patch) => {
    set({ sessions: get().sessions.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
    await api.patch(`/sessions/${id}`, patch);
  },
  deleteSession: async (id) => {
    await api.del(`/sessions/${id}`);
    const sessions = get().sessions.filter((s) => s.id !== id);
    set({ sessions });
    if (get().currentId === id) {
      if (sessions[0]) await get().selectSession(sessions[0].id);
      else await get().loadSessions();
    }
  },
  addSolve: async (s) => {
    const sessionId = get().currentId;
    if (sessionId == null) return;
    const optimistic: Solve = {
      id: tempId--,
      session_id: sessionId,
      comment: "",
      created_at: Date.now(),
      ...s,
    } as Solve;
    set({ solves: [...get().solves, optimistic] });
    recordActivity("practice", 1); // a solve keeps the daily streak going
    try {
      const saved = await api.post<Solve>(`/sessions/${sessionId}/solves`, { ...s, created_at: optimistic.created_at });
      set({ solves: get().solves.map((x) => (x.id === optimistic.id ? saved : x)) });
      set({ sessions: get().sessions.map((x) => (x.id === sessionId ? { ...x, solve_count: (x.solve_count ?? 0) + 1 } : x)) });
    } catch (e) {
      console.error(e);
      set({ solves: get().solves.filter((x) => x.id !== optimistic.id) });
      throw e;
    }
  },
  updateSolve: async (id, patch) => {
    if (patch.session_id != null && patch.session_id !== get().currentId)
      set({ solves: get().solves.filter((s) => s.id !== id) });
    else set({ solves: get().solves.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
    if (id > 0) await api.patch(`/solves/${id}`, patch);
  },
  deleteSolve: async (id) => {
    set({ solves: get().solves.filter((s) => s.id !== id) });
    if (id > 0) await api.del(`/solves/${id}`);
  },
  clearSession: async () => {
    const id = get().currentId;
    if (id == null) return;
    await api.del(`/sessions/${id}/solves`);
    set({ solves: [] });
  },
  importSolves: async (sessionId, solves) => {
    const r = await api.post<{ imported: number }>(`/sessions/${sessionId}/import`, { solves });
    await get().loadSessions();
    await get().selectSession(sessionId);
    return r.imported;
  },
  reset: () => set({ sessions: [], currentId: null, solves: [] }),
}));
