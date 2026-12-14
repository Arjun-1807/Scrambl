# Scrambl build progress (checkpoint file)

If a session ends, the next session reads this file and continues from the first unchecked item.

Stack: npm workspaces. `server/` is Node 22 (runs .ts directly through type stripping) with Express, node:sqlite, JWT cookie auth and bcryptjs.
`web/` is Vite + React + TS + Tailwind v4. The cube logic lives in `web/src/cube` and uses explicit .ts imports so Node scripts can reuse it.
cubing.js provides WCA scrambles, the 3x3 solver and the 2D/3D players. Smart cube / Bluetooth support is deliberately left out.

## Phases
- [x] A. Scaffold, auth, DB, app shell (Strati-like UI), timer, scrambles, sessions, stats, settings
- [ ] B. Cube lib (facelets, cubies, SVG case images), verified OLL/PLL/F2L/ZBLL data, alg trainer (Train/Drill/Recap, statuses, per-case stats)
- [ ] C. Cross trainer (move-count filter) and F2L trainer (optimal solutions via worker)
- [ ] D. BLD: letter scheme, memo tracing (OP/OP, M2/OP, 3-style), generated comm/setup tables, letter-pair words, flashcards, drills
- [ ] E. Browser testing via Claude in Chrome, Docker, README

## Notes / decisions
- Dev: `npm run dev` (server :3001, vite :5173 proxies /api). Dev test account in .env.example comments.
- cubing.js <-> our cubie mapping lives in web/src/cube/solver333.ts (verified by scripts/test-solver.ts).
