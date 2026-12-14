import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { randomBytes } from "node:crypto";
import { db } from "./db.ts";

const COOKIE = "scrambl_token";
const MAX_AGE_S = 60 * 60 * 24 * 60; // 60 days

/** JWT_SECRET if set, otherwise one generated once and kept in the database
 *  (so logins survive restarts even on hosts without a persistent disk). */
async function loadSecret(): Promise<string> {
  if (process.env.JWT_SECRET) return process.env.JWT_SECRET;
  await db.run("INSERT INTO app_meta (key, value) VALUES ('jwt_secret', ?) ON CONFLICT (key) DO NOTHING", [randomBytes(48).toString("hex")]);
  return (await db.one("SELECT value FROM app_meta WHERE key = 'jwt_secret'"))!.value;
}
const SECRET = await loadSecret();

export interface AuthedRequest extends Request {
  userId: number;
  username: string;
}

export function setAuthCookie(res: Response, user: { id: number; username: string }) {
  const token = jwt.sign({ sub: user.id, name: user.username }, SECRET, { expiresIn: MAX_AGE_S });
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.COOKIE_SECURE === "true",
    maxAge: MAX_AGE_S * 1000,
    path: "/",
  });
}

export function clearAuthCookie(res: Response) {
  res.clearCookie(COOKIE, { path: "/" });
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.status(401).json({ error: "Not signed in" });
  try {
    const payload = jwt.verify(token, SECRET) as unknown as { sub: number; name: string };
    (req as AuthedRequest).userId = Number(payload.sub);
    (req as AuthedRequest).username = payload.name;
    next();
  } catch {
    clearAuthCookie(res);
    res.status(401).json({ error: "Session expired" });
  }
}

// Tiny in-memory limiter for login/register attempts per IP.
const attempts = new Map<string, { n: number; reset: number }>();
export function rateLimit(req: Request, res: Response, next: NextFunction) {
  const ip = req.ip ?? "?";
  const now = Date.now();
  const a = attempts.get(ip);
  if (!a || a.reset < now) attempts.set(ip, { n: 1, reset: now + 15 * 60_000 });
  else if (++a.n > 30) return res.status(429).json({ error: "Too many attempts, try again later" });
  next();
}
