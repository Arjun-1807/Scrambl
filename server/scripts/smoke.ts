// End-to-end API check against a running server: node server/scripts/smoke.ts [baseUrl]
// Creates a throwaway user, exercises every endpoint, then deletes the user.
const base = process.argv[2] ?? "http://localhost:3001";
let cookie = "";
async function call(method: string, path: string, body?: unknown) {
  const r = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json", cookie },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const set = r.headers.get("set-cookie");
  if (set) cookie = set.split(";")[0];
  const j = await r.json().catch(() => null);
  return { status: r.status, j };
}
let fails = 0;
function check(name: string, ok: boolean, info?: unknown) {
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} ${name}${ok ? "" : " " + JSON.stringify(info)}`);
}

const user = "smoke_" + Math.random().toString(36).slice(2, 8);
const pw = "smoke-pass-123";
check("health", (await call("GET", "/api/health")).j?.ok === true);
let r = await call("POST", "/api/auth/register", { username: user, password: pw, invite: process.env.INVITE_CODE });
check("register", r.status === 200 && typeof r.j?.id === "number", r);
check("duplicate username (case-insensitive)", (await call("POST", "/api/auth/register", { username: user.toUpperCase(), password: pw, invite: process.env.INVITE_CODE })).status === 409);
cookie = "";
r = await call("POST", "/api/auth/login", { username: user.toUpperCase(), password: pw });
check("login (case-insensitive)", r.status === 200, r);
check("wrong password", (await call("POST", "/api/auth/login", { username: user, password: "nope" })).status === 401);
r = await call("POST", "/api/auth/login", { username: user, password: pw });
r = await call("GET", "/api/auth/me");
check("me", r.j?.username === user, r);

r = await call("GET", "/api/sessions");
check("default session", r.j?.length === 1 && r.j[0].solve_count === 0, r);
const s1 = r.j[0].id;
r = await call("POST", "/api/sessions", { name: "OH", puzzle: "333" });
check("create session", r.j?.name === "OH" && r.j.sort_order === 1, r);
const s2 = r.j.id;
r = await call("PATCH", `/api/sessions/${s2}`, { name: "One-handed" });
check("rename session", r.j?.name === "One-handed", r);

r = await call("POST", `/api/sessions/${s1}/solves`, { time_ms: 12345, scramble: "R U R' U'", penalty: 2000 });
check("add solve", r.j?.time_ms === 12345 && r.j.penalty === 2000 && typeof r.j.created_at === "number", r);
const solveId = r.j.id;
check("invalid solve rejected", (await call("POST", `/api/sessions/${s1}/solves`, { time_ms: -5 })).status === 400);
r = await call("PATCH", `/api/solves/${solveId}`, { penalty: -1, comment: "dnf", session_id: s2 });
check("edit + move solve", r.j?.penalty === -1 && r.j.session_id === s2, r);
const many = Array.from({ length: 1200 }, (_, i) => ({ time_ms: 10000 + i, created_at: 1_700_000_000_000 + i }));
r = await call("POST", `/api/sessions/${s1}/import`, { solves: [...many, { time_ms: "x" }] });
check("import 1200 (skips invalid)", r.j?.imported === 1200, r);
r = await call("GET", `/api/sessions/${s1}/solves`);
check("list solves ordered", r.j?.length === 1200 && r.j[0].time_ms === 10000 && r.j[1199].time_ms === 11199, r.j?.length);
r = await call("GET", "/api/sessions");
check("solve counts", r.j?.find((x: any) => x.id === s1)?.solve_count === 1200 && r.j.find((x: any) => x.id === s2)?.solve_count === 1, r.j);
await call("DELETE", `/api/sessions/${s1}/solves`);
check("clear session", (await call("GET", `/api/sessions/${s1}/solves`)).j?.length === 0);
await call("DELETE", `/api/solves/${solveId}`);
check("delete solve", (await call("GET", `/api/sessions/${s2}/solves`)).j?.length === 0);

await call("PUT", "/api/kv/settings", { value: { a: 1 } });
await call("PUT", "/api/kv/settings", { value: { a: 2, b: [1, 2] } });
r = await call("GET", "/api/kv");
check("kv upsert", r.j?.settings?.a === 2 && r.j.settings.b.length === 2, r);

r = await call("POST", "/api/trainer/results", { set_id: "pll", case_id: "T", time_ms: 1500, extra: { x: 1 } });
check("trainer result", r.j?.case_id === "T" && typeof r.j.id === "number", r);
await call("POST", "/api/trainer/results", { set_id: "oll", case_id: "21", time_ms: 900 });
check("trainer filter", (await call("GET", "/api/trainer/results?set=pll")).j?.length === 1);
await call("DELETE", "/api/trainer/results?set=pll");
check("trainer clear set", (await call("GET", "/api/trainer/results")).j?.length === 1);

await call("DELETE", `/api/sessions/${s2}`);
check("delete session", (await call("GET", "/api/sessions")).j?.length === 1);
check("other users' data hidden", (await call("GET", `/api/sessions/999999/solves`)).status === 404);

r = await call("DELETE", "/api/auth/account", { password: pw });
check("delete account", r.status === 200, r);
check("signed out after delete", (await call("GET", "/api/auth/me")).status === 401);
console.log(fails ? `${fails} FAILED` : "all API checks passed");
process.exit(fails ? 1 : 0);
