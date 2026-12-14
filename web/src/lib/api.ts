export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function req<T>(method: string, url: string, body?: unknown): Promise<T> {
  const res = await fetch("/api" + url, {
    method,
    headers: body !== undefined ? { "content-type": "application/json" } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    credentials: "same-origin",
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error ?? res.statusText);
  return data as T;
}

export const api = {
  get: <T>(url: string) => req<T>("GET", url),
  post: <T>(url: string, body?: unknown) => req<T>("POST", url, body ?? {}),
  put: <T>(url: string, body?: unknown) => req<T>("PUT", url, body ?? {}),
  patch: <T>(url: string, body?: unknown) => req<T>("PATCH", url, body ?? {}),
  del: <T>(url: string, body?: unknown) => req<T>("DELETE", url, body),
};

export interface User {
  id: number;
  username: string;
}
export interface Session {
  id: number;
  name: string;
  puzzle: string;
  sort_order: number;
  created_at: number;
  solve_count?: number;
}
export interface Solve {
  id: number;
  session_id: number;
  time_ms: number;
  penalty: number; // 0, 2000 or -1 (DNF)
  scramble: string;
  puzzle: string;
  comment: string;
  created_at: number;
  splits?: string | null;
}
export interface TrainerResult {
  id: number;
  set_id: string;
  case_id: string;
  time_ms: number;
  mode: string;
  created_at: number;
}
