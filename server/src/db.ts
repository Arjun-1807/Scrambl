// Postgres access. Two backends with the same API:
//  - DATABASE_URL set (Neon, Supabase, any Postgres): the `pg` driver with a small pool.
//  - otherwise: PGlite, an embedded Postgres stored in DATA_DIR/pgdata (local dev, Docker).
// Queries use `?` placeholders; they are rewritten to $1, $2, ... here.
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

export type Row = Record<string, any>;
export interface Db {
  all(sql: string, params?: unknown[]): Promise<Row[]>;
  one(sql: string, params?: unknown[]): Promise<Row | undefined>;
  run(sql: string, params?: unknown[]): Promise<void>;
  /** run fn inside one transaction; everything it does is committed or rolled back together */
  tx<T>(fn: (t: Db) => Promise<T>): Promise<T>;
}

const toPg = (sql: string) => {
  let i = 0;
  return sql.replace(/\?/g, () => `$${++i}`);
};

type Exec = (sql: string, params: unknown[]) => Promise<Row[]>;
function wrap(exec: Exec, tx: Db["tx"]): Db {
  return {
    all: (sql, p = []) => exec(toPg(sql), p),
    one: async (sql, p = []) => (await exec(toPg(sql), p))[0],
    run: async (sql, p = []) => void (await exec(toPg(sql), p)),
    tx,
  };
}

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  created_at BIGINT NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS users_username_lower ON users (lower(username));
CREATE TABLE IF NOT EXISTS sessions (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  puzzle TEXT NOT NULL DEFAULT '333',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS solves (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_id INTEGER NOT NULL REFERENCES sessions(id) ON DELETE CASCADE,
  time_ms INTEGER NOT NULL,
  penalty INTEGER NOT NULL DEFAULT 0,
  scramble TEXT NOT NULL DEFAULT '',
  puzzle TEXT NOT NULL DEFAULT '333',
  comment TEXT NOT NULL DEFAULT '',
  splits TEXT,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS solves_session ON solves(session_id, created_at);
CREATE TABLE IF NOT EXISTS kv (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  value TEXT NOT NULL,
  updated_at BIGINT NOT NULL,
  PRIMARY KEY (user_id, key)
);
CREATE TABLE IF NOT EXISTS trainer_results (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  set_id TEXT NOT NULL,
  case_id TEXT NOT NULL,
  time_ms INTEGER NOT NULL,
  mode TEXT NOT NULL DEFAULT 'train',
  extra TEXT,
  created_at BIGINT NOT NULL
);
CREATE INDEX IF NOT EXISTS trainer_user_set ON trainer_results(user_id, set_id);
CREATE TABLE IF NOT EXISTS app_meta (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);
`;

async function connect(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const pg = (await import("pg")).default;
    // BIGINT (timestamps, counts) as JS numbers; ms timestamps fit safely.
    pg.types.setTypeParser(20, (v: string) => Number(v));
    const local = /localhost|127\.0\.0\.1/.test(url);
    const pool = new pg.Pool({ connectionString: url, max: 5, ssl: local || /sslmode=disable/.test(url) ? undefined : { rejectUnauthorized: false } });
    pool.on("error", (e) => console.error("postgres pool error", e.message));
    const exec = (client: { query: (s: string, p: unknown[]) => Promise<{ rows: Row[] }> }): Exec => async (s, p) => (await client.query(s, p)).rows;
    const db: Db = wrap(exec(pool), async (fn) => {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const inner = wrap(exec(client), (f) => f(inner));
        const out = await fn(inner);
        await client.query("COMMIT");
        return out;
      } catch (e) {
        await client.query("ROLLBACK").catch(() => {});
        throw e;
      } finally {
        client.release();
      }
    });
    console.log("database: postgres (DATABASE_URL)");
    return db;
  }
  const { PGlite, types } = await import("@electric-sql/pglite");
  const dir = resolve(process.env.DATA_DIR ?? "data", "pgdata");
  mkdirSync(dir, { recursive: true });
  const parsers = { [types.INT8]: (v: string) => Number(v) };
  const lite = new PGlite(dir, { parsers });
  type Q = { query: (s: string, p: unknown[], o?: object) => Promise<{ rows: unknown[] }> };
  const exec = (q: Q): Exec => async (s, p) => (await q.query(s, p, { parsers })).rows as Row[];
  // PGlite is single-connection: serialise transactions so they never interleave.
  let chain: Promise<unknown> = Promise.resolve();
  const db: Db = wrap(exec(lite), (fn) => {
    const next = chain.then(() =>
      lite.transaction(async (t) => {
        const inner = wrap(exec(t as unknown as Q), (f) => f(inner));
        return fn(inner);
      }),
    );
    chain = next.catch(() => {});
    return next;
  });
  console.log(`database: PGlite (${dir})`);
  return db;
}

export const db = await connect();
await db.tx(async (t) => {
  for (const stmt of SCHEMA.split(";").map((s) => s.trim()).filter(Boolean)) await t.run(stmt);
});
