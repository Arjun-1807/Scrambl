import express from "express";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { db, type Db, type Row } from "./db.ts";
import { requireAuth, setAuthCookie, clearAuthCookie, rateLimit, type AuthedRequest } from "./auth.ts";

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "20mb" }));
app.use(cookieParser());

const now = () => Date.now();
const uid = (req: Request) => (req as AuthedRequest).userId;
const int = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

// Keep-alive / uptime check. Doesn't touch the database, so pinging it never wakes Neon.
app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

// ---------- auth ----------
const REGISTRATION = process.env.REGISTRATION ?? "open"; // open | invite | closed
const INVITE_CODE = process.env.INVITE_CODE ?? "";

async function createDefaultSession(t: Db, userId: number) {
  await t.run("INSERT INTO sessions (user_id, name, puzzle, sort_order, created_at) VALUES (?, ?, ?, 0, ?)", [userId, "3x3", "333", now()]);
}

app.get("/api/auth/config", (_req, res) => {
  res.json({ registration: REGISTRATION });
});

app.post("/api/auth/register", rateLimit, async (req, res) => {
  if (REGISTRATION === "closed") return res.status(403).json({ error: "Registration is closed" });
  const { username, password, invite } = req.body ?? {};
  if (REGISTRATION === "invite" && invite !== INVITE_CODE) return res.status(403).json({ error: "Invalid invite code" });
  if (typeof username !== "string" || !/^[A-Za-z0-9_.-]{3,24}$/.test(username))
    return res.status(400).json({ error: "Username must be 3-24 letters, digits, _ . or -" });
  if (typeof password !== "string" || password.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });
  if (await db.one("SELECT id FROM users WHERE lower(username) = lower(?)", [username])) return res.status(409).json({ error: "Username already taken" });
  const hash = await bcrypt.hash(password, 10);
  let id: number;
  try {
    id = await db.tx(async (t) => {
      const u = (await t.one("INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?) RETURNING id", [username, hash, now()]))!;
      await createDefaultSession(t, u.id);
      return u.id as number;
    });
  } catch {
    return res.status(409).json({ error: "Username already taken" });
  }
  setAuthCookie(res, { id, username });
  res.json({ id, username });
});

app.post("/api/auth/login", rateLimit, async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string") return res.status(400).json({ error: "Missing credentials" });
  const u = await db.one("SELECT * FROM users WHERE lower(username) = lower(?)", [username]);
  if (!u || !(await bcrypt.compare(password, u.password_hash))) return res.status(401).json({ error: "Wrong username or password" });
  setAuthCookie(res, { id: u.id, username: u.username });
  res.json({ id: u.id, username: u.username });
});

app.post("/api/auth/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, async (req, res) => {
  const u = await db.one("SELECT id, username, created_at FROM users WHERE id = ?", [uid(req)]);
  if (!u) {
    clearAuthCookie(res);
    return res.status(401).json({ error: "User not found" });
  }
  res.json(u);
});

app.post("/api/auth/password", requireAuth, async (req, res) => {
  const { oldPassword, newPassword } = req.body ?? {};
  const u = (await db.one("SELECT * FROM users WHERE id = ?", [uid(req)]))!;
  if (!(await bcrypt.compare(String(oldPassword ?? ""), u.password_hash))) return res.status(401).json({ error: "Current password is wrong" });
  if (typeof newPassword !== "string" || newPassword.length < 6) return res.status(400).json({ error: "Password must be at least 6 characters" });
  await db.run("UPDATE users SET password_hash = ? WHERE id = ?", [await bcrypt.hash(newPassword, 10), uid(req)]);
  res.json({ ok: true });
});

app.delete("/api/auth/account", requireAuth, async (req, res) => {
  const u = (await db.one("SELECT * FROM users WHERE id = ?", [uid(req)]))!;
  if (!(await bcrypt.compare(String(req.body?.password ?? ""), u.password_hash))) return res.status(401).json({ error: "Password is wrong" });
  await db.run("DELETE FROM users WHERE id = ?", [uid(req)]);
  clearAuthCookie(res);
  res.json({ ok: true });
});

// ---------- sessions ----------
const api = express.Router();
api.use(requireAuth);

async function ownSession(req: Request, res: Response): Promise<Row | undefined> {
  const s = await db.one("SELECT * FROM sessions WHERE id = ? AND user_id = ?", [int(req.params.id), uid(req)]);
  if (!s) res.status(404).json({ error: "Session not found" });
  return s;
}

api.get("/sessions", async (req, res) => {
  const q = `SELECT s.*, (SELECT COUNT(*)::int FROM solves WHERE session_id = s.id) AS solve_count
             FROM sessions s WHERE user_id = ? ORDER BY sort_order, id`;
  let rows = await db.all(q, [uid(req)]);
  if (rows.length === 0) {
    await createDefaultSession(db, uid(req));
    rows = await db.all(q, [uid(req)]);
  }
  res.json(rows);
});

api.post("/sessions", async (req, res) => {
  const name = String(req.body?.name ?? "New session").slice(0, 60) || "New session";
  const puzzle = String(req.body?.puzzle ?? "333").slice(0, 40);
  const row = await db.one(
    `INSERT INTO sessions (user_id, name, puzzle, sort_order, created_at)
     VALUES (?, ?, ?, (SELECT COALESCE(MAX(sort_order), 0) + 1 FROM sessions WHERE user_id = ?), ?)
     RETURNING *, 0 AS solve_count`,
    [uid(req), name, puzzle, uid(req), now()],
  );
  res.json(row);
});

api.patch("/sessions/:id", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  const name = req.body?.name != null ? String(req.body.name).slice(0, 60) : s.name;
  const puzzle = req.body?.puzzle != null ? String(req.body.puzzle).slice(0, 40) : s.puzzle;
  const order = req.body?.sort_order != null && Number.isFinite(int(req.body.sort_order)) ? int(req.body.sort_order) : s.sort_order;
  await db.run("UPDATE sessions SET name = ?, puzzle = ?, sort_order = ? WHERE id = ?", [name, puzzle, order, s.id]);
  res.json({ ...s, name, puzzle, sort_order: order });
});

api.delete("/sessions/:id", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  await db.run("DELETE FROM sessions WHERE id = ?", [s.id]);
  res.json({ ok: true });
});

// ---------- solves ----------
api.get("/sessions/:id/solves", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  res.json(await db.all("SELECT * FROM solves WHERE session_id = ? ORDER BY created_at, id", [s.id]));
});

const SOLVE_COLS = "(user_id, session_id, time_ms, penalty, scramble, puzzle, comment, splits, created_at)";
/** validated column values for one solve, or null if it is invalid */
function solveValues(userId: number, sessionId: number, puzzle: string, b: Row): unknown[] | null {
  const time = int(b.time_ms);
  if (!Number.isFinite(time) || time < 0 || time > 1e9) return null;
  const penalty = [0, 2000, -1].includes(int(b.penalty)) ? int(b.penalty) : 0;
  return [
    userId,
    sessionId,
    time,
    penalty,
    String(b.scramble ?? "").slice(0, 4000),
    String(b.puzzle ?? puzzle).slice(0, 40),
    String(b.comment ?? "").slice(0, 2000),
    b.splits ? JSON.stringify(b.splits).slice(0, 4000) : null,
    Number.isFinite(int(b.created_at)) ? int(b.created_at) : now(),
  ];
}

api.post("/sessions/:id/solves", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  const v = solveValues(uid(req), s.id, s.puzzle, req.body ?? {});
  if (!v) return res.status(400).json({ error: "Invalid solve" });
  res.json(await db.one(`INSERT INTO solves ${SOLVE_COLS} VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`, v));
});

api.post("/sessions/:id/import", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  const list: Row[] = Array.isArray(req.body?.solves) ? req.body.solves.slice(0, 100000) : [];
  const rows = list.map((b) => solveValues(uid(req), s.id, s.puzzle, b ?? {})).filter((v): v is unknown[] => !!v);
  // multi-row inserts in chunks: one round trip per 500 solves instead of one per solve
  await db.tx(async (t) => {
    for (let i = 0; i < rows.length; i += 500) {
      const chunk = rows.slice(i, i + 500);
      await t.run(`INSERT INTO solves ${SOLVE_COLS} VALUES ${chunk.map(() => "(?, ?, ?, ?, ?, ?, ?, ?, ?)").join(", ")}`, chunk.flat());
    }
  });
  res.json({ imported: rows.length });
});

api.delete("/sessions/:id/solves", async (req, res) => {
  const s = await ownSession(req, res);
  if (!s) return;
  await db.run("DELETE FROM solves WHERE session_id = ?", [s.id]);
  res.json({ ok: true });
});

api.patch("/solves/:id", async (req, res) => {
  const row = await db.one("SELECT * FROM solves WHERE id = ? AND user_id = ?", [int(req.params.id), uid(req)]);
  if (!row) return res.status(404).json({ error: "Solve not found" });
  const b = req.body ?? {};
  const penalty = b.penalty != null && [0, 2000, -1].includes(int(b.penalty)) ? int(b.penalty) : row.penalty;
  const comment = b.comment != null ? String(b.comment).slice(0, 2000) : row.comment;
  let sessionId = row.session_id;
  if (b.session_id != null && (await db.one("SELECT id FROM sessions WHERE id = ? AND user_id = ?", [int(b.session_id), uid(req)]))) sessionId = int(b.session_id);
  await db.run("UPDATE solves SET penalty = ?, comment = ?, session_id = ? WHERE id = ?", [penalty, comment, sessionId, row.id]);
  res.json({ ...row, penalty, comment, session_id: sessionId });
});

api.delete("/solves/:id", async (req, res) => {
  await db.run("DELETE FROM solves WHERE id = ? AND user_id = ?", [int(req.params.id), uid(req)]);
  res.json({ ok: true });
});

// ---------- key/value user data (settings, schemes, alg choices, statuses) ----------
api.get("/kv", async (req, res) => {
  const out: Record<string, unknown> = {};
  for (const r of await db.all("SELECT key, value FROM kv WHERE user_id = ?", [uid(req)])) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      /* ignore */
    }
  }
  res.json(out);
});

api.put("/kv/:key", async (req, res) => {
  const key = String(req.params.key).slice(0, 80);
  const value = JSON.stringify(req.body?.value ?? null);
  if (value.length > 2_000_000) return res.status(413).json({ error: "Value too large" });
  await db.run(
    `INSERT INTO kv (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    [uid(req), key, value, now()],
  );
  res.json({ ok: true });
});

// ---------- trainer results ----------
api.get("/trainer/results", async (req, res) => {
  const set = String(req.query.set ?? "");
  res.json(
    set
      ? await db.all("SELECT * FROM trainer_results WHERE user_id = ? AND set_id = ? ORDER BY id", [uid(req), set])
      : await db.all("SELECT * FROM trainer_results WHERE user_id = ? ORDER BY id", [uid(req)]),
  );
});

api.post("/trainer/results", async (req, res) => {
  const b = req.body ?? {};
  const time = int(b.time_ms);
  if (!Number.isFinite(time) || time < 0) return res.status(400).json({ error: "bad time" });
  res.json(
    await db.one(
      "INSERT INTO trainer_results (user_id, set_id, case_id, time_ms, mode, extra, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING *",
      [uid(req), String(b.set_id ?? "").slice(0, 40), String(b.case_id ?? "").slice(0, 80), time, String(b.mode ?? "train").slice(0, 20), b.extra ? JSON.stringify(b.extra).slice(0, 4000) : null, now()],
    ),
  );
});

api.delete("/trainer/results/:id", async (req, res) => {
  await db.run("DELETE FROM trainer_results WHERE id = ? AND user_id = ?", [int(req.params.id), uid(req)]);
  res.json({ ok: true });
});

api.delete("/trainer/results", async (req, res) => {
  const set = String(req.query.set ?? "");
  if (!set) return res.status(400).json({ error: "set required" });
  await db.run("DELETE FROM trainer_results WHERE user_id = ? AND set_id = ?", [uid(req), set]);
  res.json({ ok: true });
});

app.use("/api", api);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));
// errors from async handlers (Express 5 forwards rejected promises here)
app.use("/api", (err: unknown, _req: Request, res: Response, _next: express.NextFunction) => {
  console.error(err);
  res.status(500).json({ error: "Server error" });
});

// ---------- static web build ----------
const here = dirname(fileURLToPath(import.meta.url));
const webDist = resolve(here, "../../web/dist");
if (existsSync(webDist)) {
  app.use(express.static(webDist, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(resolve(webDist, "index.html")));
}

const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () => console.log(`Scrambl server on http://localhost:${PORT}`));
