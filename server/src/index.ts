import express from "express";
import type { Request, Response } from "express";
import cookieParser from "cookie-parser";
import bcrypt from "bcryptjs";
import { existsSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { db } from "./db.ts";
import { requireAuth, setAuthCookie, clearAuthCookie, rateLimit, type AuthedRequest } from "./auth.ts";

const app = express();
app.set("trust proxy", 1);
app.use(express.json({ limit: "20mb" }));
app.use(cookieParser());

const now = () => Date.now();
type Row = Record<string, any>;
const uid = (req: Request) => (req as AuthedRequest).userId;
const int = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.trunc(n) : NaN;
};

// ---------- auth ----------
const REGISTRATION = process.env.REGISTRATION ?? "open"; // open | invite | closed
const INVITE_CODE = process.env.INVITE_CODE ?? "";

function createDefaultSession(userId: number) {
  db.prepare("INSERT INTO sessions (user_id, name, puzzle, sort_order, created_at) VALUES (?, ?, ?, 0, ?)").run(
    userId,
    "3x3",
    "333",
    now(),
  );
}

app.get("/api/auth/config", (_req, res) => {
  res.json({ registration: REGISTRATION });
});

app.post("/api/auth/register", rateLimit, async (req, res) => {
  if (REGISTRATION === "closed") return res.status(403).json({ error: "Registration is closed" });
  const { username, password, invite } = req.body ?? {};
  if (REGISTRATION === "invite" && invite !== INVITE_CODE)
    return res.status(403).json({ error: "Invalid invite code" });
  if (typeof username !== "string" || !/^[A-Za-z0-9_.-]{3,24}$/.test(username))
    return res.status(400).json({ error: "Username must be 3-24 letters, digits, _ . or -" });
  if (typeof password !== "string" || password.length < 6)
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  const exists = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
  if (exists) return res.status(409).json({ error: "Username already taken" });
  const hash = await bcrypt.hash(password, 10);
  const r = db
    .prepare("INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)")
    .run(username, hash, now());
  const id = Number(r.lastInsertRowid);
  createDefaultSession(id);
  setAuthCookie(res, { id, username });
  res.json({ id, username });
});

app.post("/api/auth/login", rateLimit, async (req, res) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== "string" || typeof password !== "string")
    return res.status(400).json({ error: "Missing credentials" });
  const u = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as Row | undefined;
  if (!u || !(await bcrypt.compare(password, u.password_hash)))
    return res.status(401).json({ error: "Wrong username or password" });
  setAuthCookie(res, { id: u.id, username: u.username });
  res.json({ id: u.id, username: u.username });
});

app.post("/api/auth/logout", (_req, res) => {
  clearAuthCookie(res);
  res.json({ ok: true });
});

app.get("/api/auth/me", requireAuth, (req, res) => {
  const u = db.prepare("SELECT id, username, created_at FROM users WHERE id = ?").get(uid(req)) as Row | undefined;
  if (!u) {
    clearAuthCookie(res);
    return res.status(401).json({ error: "User not found" });
  }
  res.json(u);
});

app.post("/api/auth/password", requireAuth, async (req, res) => {
  const { oldPassword, newPassword } = req.body ?? {};
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(uid(req)) as Row;
  if (!(await bcrypt.compare(String(oldPassword ?? ""), u.password_hash)))
    return res.status(401).json({ error: "Current password is wrong" });
  if (typeof newPassword !== "string" || newPassword.length < 6)
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(await bcrypt.hash(newPassword, 10), uid(req));
  res.json({ ok: true });
});

app.delete("/api/auth/account", requireAuth, async (req, res) => {
  const u = db.prepare("SELECT * FROM users WHERE id = ?").get(uid(req)) as Row;
  if (!(await bcrypt.compare(String(req.body?.password ?? ""), u.password_hash)))
    return res.status(401).json({ error: "Password is wrong" });
  db.prepare("DELETE FROM users WHERE id = ?").run(uid(req));
  clearAuthCookie(res);
  res.json({ ok: true });
});

// ---------- sessions ----------
const api = express.Router();
api.use(requireAuth);

function ownSession(req: Request, res: Response): Row | undefined {
  const s = db.prepare("SELECT * FROM sessions WHERE id = ? AND user_id = ?").get(int(req.params.id), uid(req)) as
    | Row
    | undefined;
  if (!s) res.status(404).json({ error: "Session not found" });
  return s;
}

api.get("/sessions", (req, res) => {
  const rows = db
    .prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM solves WHERE session_id = s.id) AS solve_count
       FROM sessions s WHERE user_id = ? ORDER BY sort_order, id`,
    )
    .all(uid(req));
  if (rows.length === 0) {
    createDefaultSession(uid(req));
    return res.json(db.prepare("SELECT *, 0 AS solve_count FROM sessions WHERE user_id = ?").all(uid(req)));
  }
  res.json(rows);
});

api.post("/sessions", (req, res) => {
  const name = String(req.body?.name ?? "New session").slice(0, 60) || "New session";
  const puzzle = String(req.body?.puzzle ?? "333").slice(0, 40);
  const max = db.prepare("SELECT COALESCE(MAX(sort_order), 0) AS m FROM sessions WHERE user_id = ?").get(uid(req)) as Row;
  const r = db
    .prepare("INSERT INTO sessions (user_id, name, puzzle, sort_order, created_at) VALUES (?, ?, ?, ?, ?)")
    .run(uid(req), name, puzzle, Number(max.m) + 1, now());
  res.json(db.prepare("SELECT *, 0 AS solve_count FROM sessions WHERE id = ?").get(Number(r.lastInsertRowid)));
});

api.patch("/sessions/:id", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  const name = req.body?.name != null ? String(req.body.name).slice(0, 60) : s.name;
  const puzzle = req.body?.puzzle != null ? String(req.body.puzzle).slice(0, 40) : s.puzzle;
  const order = req.body?.sort_order != null ? int(req.body.sort_order) : s.sort_order;
  db.prepare("UPDATE sessions SET name = ?, puzzle = ?, sort_order = ? WHERE id = ?").run(name, puzzle, order, s.id);
  res.json({ ...s, name, puzzle, sort_order: order });
});

api.delete("/sessions/:id", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  db.prepare("DELETE FROM sessions WHERE id = ?").run(s.id);
  res.json({ ok: true });
});

// ---------- solves ----------
api.get("/sessions/:id/solves", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  res.json(db.prepare("SELECT * FROM solves WHERE session_id = ? ORDER BY created_at, id").all(s.id));
});

function insertSolve(userId: number, sessionId: number, puzzle: string, b: Row) {
  const time = int(b.time_ms);
  if (!Number.isFinite(time) || time < 0 || time > 1e9) throw new Error("bad time");
  const penalty = [0, 2000, -1].includes(int(b.penalty)) ? int(b.penalty) : 0;
  const r = db
    .prepare(
      `INSERT INTO solves (user_id, session_id, time_ms, penalty, scramble, puzzle, comment, splits, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      userId,
      sessionId,
      time,
      penalty,
      String(b.scramble ?? "").slice(0, 4000),
      String(b.puzzle ?? puzzle).slice(0, 40),
      String(b.comment ?? "").slice(0, 2000),
      b.splits ? JSON.stringify(b.splits).slice(0, 4000) : null,
      Number.isFinite(int(b.created_at)) ? int(b.created_at) : now(),
    );
  return Number(r.lastInsertRowid);
}

api.post("/sessions/:id/solves", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  try {
    const id = insertSolve(uid(req), s.id, s.puzzle, req.body ?? {});
    res.json(db.prepare("SELECT * FROM solves WHERE id = ?").get(id));
  } catch {
    res.status(400).json({ error: "Invalid solve" });
  }
});

api.post("/sessions/:id/import", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  const list = Array.isArray(req.body?.solves) ? req.body.solves : [];
  let n = 0;
  db.exec("BEGIN");
  try {
    for (const b of list.slice(0, 100000)) {
      try {
        insertSolve(uid(req), s.id, s.puzzle, b);
        n++;
      } catch {
        /* skip invalid rows */
      }
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    return res.status(500).json({ error: String(e) });
  }
  res.json({ imported: n });
});

api.delete("/sessions/:id/solves", (req, res) => {
  const s = ownSession(req, res);
  if (!s) return;
  db.prepare("DELETE FROM solves WHERE session_id = ?").run(s.id);
  res.json({ ok: true });
});

api.patch("/solves/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM solves WHERE id = ? AND user_id = ?").get(int(req.params.id), uid(req)) as
    | Row
    | undefined;
  if (!row) return res.status(404).json({ error: "Solve not found" });
  const b = req.body ?? {};
  const penalty = b.penalty != null && [0, 2000, -1].includes(int(b.penalty)) ? int(b.penalty) : row.penalty;
  const comment = b.comment != null ? String(b.comment).slice(0, 2000) : row.comment;
  let sessionId = row.session_id;
  if (b.session_id != null) {
    const target = db.prepare("SELECT id FROM sessions WHERE id = ? AND user_id = ?").get(int(b.session_id), uid(req));
    if (target) sessionId = int(b.session_id);
  }
  db.prepare("UPDATE solves SET penalty = ?, comment = ?, session_id = ? WHERE id = ?").run(
    penalty,
    comment,
    sessionId,
    row.id,
  );
  res.json({ ...row, penalty, comment, session_id: sessionId });
});

api.delete("/solves/:id", (req, res) => {
  db.prepare("DELETE FROM solves WHERE id = ? AND user_id = ?").run(int(req.params.id), uid(req));
  res.json({ ok: true });
});

// ---------- key/value user data (settings, schemes, alg choices, statuses) ----------
api.get("/kv", (req, res) => {
  const rows = db.prepare("SELECT key, value FROM kv WHERE user_id = ?").all(uid(req)) as Row[];
  const out: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      out[r.key] = JSON.parse(r.value);
    } catch {
      /* ignore */
    }
  }
  res.json(out);
});

api.put("/kv/:key", (req, res) => {
  const key = String(req.params.key).slice(0, 80);
  const value = JSON.stringify(req.body?.value ?? null);
  if (value.length > 2_000_000) return res.status(413).json({ error: "Value too large" });
  db.prepare(
    `INSERT INTO kv (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
  ).run(uid(req), key, value, now());
  res.json({ ok: true });
});

// ---------- trainer results ----------
api.get("/trainer/results", (req, res) => {
  const set = String(req.query.set ?? "");
  const rows = set
    ? db.prepare("SELECT * FROM trainer_results WHERE user_id = ? AND set_id = ? ORDER BY id").all(uid(req), set)
    : db.prepare("SELECT * FROM trainer_results WHERE user_id = ? ORDER BY id").all(uid(req));
  res.json(rows);
});

api.post("/trainer/results", (req, res) => {
  const b = req.body ?? {};
  const time = int(b.time_ms);
  if (!Number.isFinite(time) || time < 0) return res.status(400).json({ error: "bad time" });
  const r = db
    .prepare(
      "INSERT INTO trainer_results (user_id, set_id, case_id, time_ms, mode, extra, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
    )
    .run(
      uid(req),
      String(b.set_id ?? "").slice(0, 40),
      String(b.case_id ?? "").slice(0, 80),
      time,
      String(b.mode ?? "train").slice(0, 20),
      b.extra ? JSON.stringify(b.extra).slice(0, 4000) : null,
      now(),
    );
  res.json(db.prepare("SELECT * FROM trainer_results WHERE id = ?").get(Number(r.lastInsertRowid)));
});

api.delete("/trainer/results/:id", (req, res) => {
  db.prepare("DELETE FROM trainer_results WHERE id = ? AND user_id = ?").run(int(req.params.id), uid(req));
  res.json({ ok: true });
});

api.delete("/trainer/results", (req, res) => {
  const set = String(req.query.set ?? "");
  if (!set) return res.status(400).json({ error: "set required" });
  db.prepare("DELETE FROM trainer_results WHERE user_id = ? AND set_id = ?").run(uid(req), set);
  res.json({ ok: true });
});

app.use("/api", api);
app.use("/api", (_req, res) => res.status(404).json({ error: "Not found" }));

// ---------- static web build ----------
const here = dirname(fileURLToPath(import.meta.url));
const webDist = resolve(here, "../../web/dist");
if (existsSync(webDist)) {
  app.use(express.static(webDist, { index: false, maxAge: "1h" }));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(resolve(webDist, "index.html")));
}

const PORT = Number(process.env.PORT ?? 3001);
app.listen(PORT, () => console.log(`Scrambl server on http://localhost:${PORT}`));
