# Scrambl

A speedcubing timer and trainer for you and a few friends. It combines csTimer's timer, scrambles, sessions and stats with a Strati-style trainer for OLL, PLL, ZBLL, F2L, cross and blindfolded. Smart-cube and Bluetooth support are intentionally left out.

## Features

**Learn (for beginners)**
- A layer-by-layer beginner method in 7 steps, with goal pictures, the few algorithms you need, memory tips and 3D "show me" playback.
- Guided solve: any scramble (random or pasted) is solved step by step the way the tutorial teaches, with a plain-language reason for every move and a 3D cube that follows along.
- Step practice: positions where the earlier steps are already solved, so you can drill one step at a time, with a timer and per-step stats.
- An interactive notation reference and a learning path from first solve to full CFOP, which tracks your OLL/PLL progress.

**Timer**
- Hold-to-start timer (space or touch), with a configurable hold delay.
- WCA inspection, including voice alerts at 8 s and 12 s. Going over 15 s adds +2; over 17 s is a DNF.
- Typing mode, focus mode, and OK / +2 / DNF penalties.
- Scrambles:
  - every WCA event (random-state, from cubing.js)
  - 3x3 subsets: LL, PLL, ZBLL, COLL, LSLL, F2L, Roux CMLL, edges/corners only, <R,U>, <R,U,L>, <M,U>
  - big cubes up to 11x11
  - relays
- 2D scramble previews.
- Sessions per puzzle: create, rename, delete, and move solves between sessions.
- Import from csTimer exports, export to Scrambl JSON, csTimer JSON, or CSV.
- Stats:
  - mo3 and ao5 through ao1000 (WCA trimming), with current and best values
  - mean, standard deviation, progress chart, distribution and PB history
  - average details you can copy as text
- Keyboard shortcuts: Alt+1/2/3 sets the last solve to OK/+2/DNF, Alt+Z deletes it, Alt+N gives a new scramble, Esc cancels.

**Algorithm trainer** (OLL 57, PLL 21, F2L 41, ZBLL 472)
- Case images: top view with PLL arrows, an OLL view, and a 3D F2L view.
- Each case has a status (new / learning / learned) and multiple algs. You can add your own; custom algs are checked against the case before they are saved. Bulk import is supported.
- **Train**: real random-state scrambles that land on the case (with random AUF). Includes a progressive hint, last-case review and per-case stats. Case choice is weighted toward slow and new cases.
- **Recap**: every selected case once, then a "Round complete" screen with options to repeat the slowest cases or those slower than your mean.
- **Recognition**: see the case image, name it, and track recognition time.
- Presets for 2-look OLL and 2-look PLL.
- Hide cases you don't plan to learn, show algs grouped into triggers like (R U R' U'), and see how often each case comes up in real solves.
- Case choice while training: smart (slow and new cases more often), realistic (as often as in real solves) or uniform. → shows the hint and ← hides it.

**Solver-powered trainers**
- **Cross**: choose the cross color(s) and an exact optimal length from 1 to 8 moves. A planning timer runs while you inspect. Afterwards you see every optimal solution, an optimal-cross comparison across all six colors, and optionally the best XCross for each slot.
- **Advanced F2L**: options for:
  - target slot
  - pieces in the U layer only, or anywhere (including stuck in other slots)
  - other slots solved (and kept solved) or free
  - an allowed move set such as RU, RUF or RUFL

  It then shows optimal solutions, plus solutions one or two moves longer if you ask for them.

**Fingertricks**
- Every alg gets suggested fingertricks: which finger or wrist does each move, the starting grip, and where to regrip. When several ways are close, up to 3 are shown, ranked by effort.
- A 3D step-through player synced with the finger descriptions, and a smoothness score on every alg.
- A "✋ Fingertricks" toggle while training (hints and the last case), plus personal notes per case.
- A Fingertricks section with lessons on core techniques, trigger drills, an analyser for any alg (with comparison), and a metronome.

**Blindfolded**
- Methods: Old Pochmann, M2/OP and 3-Style (UF/UFR). The memo trainer:
  - times memo and execution separately
  - checks the letters you traced
  - shows the full memo with letter-pair images
  - gives step-by-step execution, verified by simulating it on the cube
- Letter scheme editor (Speffz by default, fully customisable) and a sticker quiz to learn it.
- Letter pairs:
  - images/words for all 576 pairs, with dictionary suggestions
  - pronounceable sounds for audio memo, plus text-to-speech
  - SM-2 spaced-repetition flashcards
  - a memo drill
- Algorithm tables:
  - 378 corner and 440 edge 3-style commutators (generated and verified)
  - M2 setups with the special cases
  - Old Pochmann setups
- A commutator drill that tracks your slowest pairs, and a "Learn" guide.

## On phones

- Bottom tab bar; pop-ups open as bottom sheets (swipe down to close).
- Timer: touch and hold until green, let go to start, tap to stop. Swipe **left/right** for the next/previous scramble, **up** for your times. Short vibrations on green and stop (Android).
- Trainers: tap the main card where desktop uses space (cross, F2L, memo, step practice, drill mode); swipe left for the next one. Guided solve: swipe left/right through the steps. Alg trainer: swipe up/down to show/hide the hint.
- "Add to Home Screen" opens it full screen like an app.

## Development

```bash
npm install
npm run dev        # API on :3001, web on :5173 (proxying /api)
```

Open http://localhost:5173 and create an account.

Other useful commands:

```bash
npm test                                   # verify OLL/PLL data (case uniqueness, F2L preserved)
node web/scripts/test-plan.ts              # simulate thousands of BLD solves for each method
node web/scripts/test-beginner.ts          # simulate the beginner-method solver (N=… env var)
node web/scripts/gen-all.ts [f2l|zbll]     # regenerate F2L/ZBLL data
node web/scripts/gen-comms.ts              # regenerate BLD comms/setups
node web/scripts/gen-pairs.ts              # regenerate letter-pair word suggestions
```

Requires Node 22.18+. The server runs TypeScript directly through Node type stripping. The database is Postgres: a hosted one when `DATABASE_URL` is set, otherwise PGlite (an embedded Postgres kept in `server/data/pgdata`), so local development needs nothing installed.

API check against a running server: `node server/scripts/smoke.ts [http://localhost:3001]` (creates and deletes a throwaway user).

## Hosting for friends

### Free: Render + Neon

Render runs the app, Neon stores the data. Both have free plans.

1. **Neon.** Create a project at neon.tech. On its dashboard, copy the connection string (it looks like `postgresql://user:password@ep-....neon.tech/neondb?sslmode=require`). The tables are created automatically on first start.
2. **Push this repo to GitHub.**
3. **Render.** At render.com: *New > Blueprint*, pick the repo. It reads `render.yaml` and asks for:
   - `DATABASE_URL`: the Neon connection string
   - `INVITE_CODE`: a code your friends need to sign up
   (`REGISTRATION=invite`, `COOKIE_SECURE=true` and a random `JWT_SECRET` are set for you.)
4. Open `https://<your-app>.onrender.com`, sign up with the invite code, and send friends the link and code.
5. **Stop it sleeping (optional).** Render's free plan sleeps after 15 idle minutes; the next visit then takes about a minute. Either:
   - add a free monitor at uptimerobot.com that checks `https://<your-app>.onrender.com/api/health` every 5-10 minutes (most reliable), or
   - in the GitHub repo: *Settings > Secrets and variables > Actions > Variables*, add `APP_URL` = `https://<your-app>.onrender.com`. The `keep-alive` workflow then pings it every 10 minutes.
   One always-on free service uses about 744 of Render's 750 free hours a month.

Every push to GitHub redeploys automatically; data stays in Neon. Once everyone has joined, set `REGISTRATION=closed` in Render.

### Your own server: Docker

```bash
INVITE_CODE=some-secret docker compose up -d --build
```

- Data lives in the `scrambl-data` volume (embedded Postgres). Set `DATABASE_URL` to use a hosted Postgres instead.
- `REGISTRATION=invite` (the compose default) means friends need the invite code to sign up. Use `open` to allow anyone, or `closed` to stop new sign-ups.
- Put it behind HTTPS, for example with Caddy (`reverse_proxy localhost:3001`) or a Cloudflare Tunnel, and set `COOKIE_SECURE=true`.
- Without Docker: `npm run build && npm start`. Environment variables are listed in `.env.example`.

## Notes

- ZBLL algs are computer-generated (two-phase), so they are correct but not finger-friendly. Add your own per case, or paste a whole alg sheet into "Bulk import algs".
- F2L algs are optimal solutions in <R,U,F,L>, chosen for ergonomics. The numbering is Scrambl's own, not the standard F2L 1-41 numbering.
- About 0.5% of random 3-Style scrambles (several twisted or flipped pieces at once) are marked "check manually" in the memo trainer.
