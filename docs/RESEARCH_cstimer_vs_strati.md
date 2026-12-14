# Speedcubing Timer & Trainer: Feature Analysis of csTimer and Strati Timer

A feature-by-feature inventory of **csTimer** (https://cstimer.net) and **Strati Timer** (https://strati-timer.com), written as a spec for building a personal timer/trainer ("Scrambl").

- Explored live in Chrome on 2026-12-14, signed in to both sites.
- Everything under "Observed" was clicked or read on the page. Anything marked *(inferred)* is my reading of how something works, not something I saw happen.
- Nothing destructive was clicked (no import/overwrite, delete-all, account changes, or Bluetooth pairing). One test drill time was recorded on Strati and then deleted.

---

## Table of contents

1. [At a glance](#1-at-a-glance)
2. [csTimer: full inventory](#2-cstimer-full-inventory)
3. [Strati Timer: full inventory](#3-strati-timer-full-inventory)
4. [Side-by-side feature matrix](#4-side-by-side-feature-matrix)
5. [Blueprint for building your own](#5-blueprint-for-building-your-own)
6. [Suggested build order](#6-suggested-build-order)

---

## 1. At a glance

| | csTimer | Strati Timer |
|---|---|---|
| Age / style | Old, very dense, utilitarian, highly configurable | New (2026), polished dark-purple UI, gamified (XP, fox mascot) |
| Strength | Huge scramble catalogue (≈50 puzzle families, hundreds of subsets), deep options, solvers, tools | **Training**: alg library with progress, Train/Drill modes, recognition trainers, **3BLD commutator trainer**, comp sim, reconstructions |
| Accounts | Optional: data lives in localStorage; sync via csTimer ID, WCA or Google | Account-based (cloud), with profile, friends, leaderboard, coaching |
| Smart cubes | Yes (Bluetooth cube + virtual cube + Stackmat) | Yes (Bluetooth cube, Bluetooth timer, virtual cube) |
| Cost | Free | Free "until the end of 2027", then VIP (monthly/yearly, prices TBA) |

---

## 2. csTimer: full inventory

### 2.1 Layout

```
┌───────────┬───────────────────────────────────────────────┐
│ ⚙  ⇪  ▦   │ [scramble type ▾][subtype ▾] ⚙  last/next     │
│  csTimer  │        D L F2 U' L2 R2 B2 D2 U' R2 ...         │  ← scramble bar
│ ☰  ¥  ⫶   ├───────────────────────────────────────────────┤
├───────────┤                                               │
│ Session[4▾]X                 18.38 (-2.74)                │  ← big timer + diff vs previous
│ current/best                 ao5: 20.51                   │
│ time mo3 ao5                 ao12: -                      │
│ solve: 6/6                                        ┌──────┐│
│ mean: 20.25                                       │ tool ││  ← tools panel (cube net etc.)
│ # time ao5 ao12                                   │ panel││
│ 6 18.38 20.51 -                                   └──────┘│
└───────────┴───────────────────────────────────────────────┘
```

**Top-left 6 buttons**

| Icon | Function |
|---|---|
| ⚙ gear | **Options** dialog (all settings, §2.4) |
| ⇪ upload | **Data Import/Export** dialog (§2.6) |
| ▦ grid | Toggle the **scramble panel** |
| csTimer logo | Shows hint messages (option "hint messages in logo") |
| ☰ list | Toggle the **times/session panel** (left column) |
| ¥ | Donate |
| ⫶ sliders | Toggle the **tools panel** |

The page also has a language picker (36 languages plus "help translation" via Crowdin).

### 2.2 Timer behaviour

- **Spacebar** timer: hold → turns ready (hold time configurable: 0 / 0.3 / 0.55 / 1 s) → release starts → any key (configurable) stops.
- Optional **WCA inspection** (15 s), with modes: Always (down) / Always (up) / Except BLD (down) / Except BLD (up) / Never; optional voice alerts at 8 s/12 s (male or female voice, volume 1–100).
- **Input methods ("Add solves by")**: Timer, Typing, Stackmat (audio-jack via microphone), MoYu Timer, Virtual Cube, Bluetooth Cube, qCube, Bluetooth Timer, Last Layer Training.
- **Multi-phase** timing (1–10 phases; press a key at each split; optional beep per phase).
- Display: update every tick / 0.1 s / seconds / inspection only / none. Optionally hide everything while timing. Milliseconds optional. Time format `hh:mm:ss.XX(X)` / `mm:ss.XX(X)` / `ss.XX(X)`.
- After a solve the big display shows the time, **a diff vs the previous solve** (coloured; "-Green+Red" by default), and the current ao5/ao12.

### 2.3 Scramble catalogue (complete, as listed in the dropdowns)

Two-level select: **family → subtype**. Families are grouped under `===WCA===`, `===OTHER===`, `===SPECIAL===`, `===JOKES===`.

**Top-level shortcuts**
- **WCA**: 3x3x3, 2x2x2, 4x4x4, 5x5x5, 6x6x6, 7x7x7, 3x3 bld, 3x3 fm, 3x3 oh, clock, megaminx, pyraminx, skewb, FTO, sq1, 4x4 bld, 5x5 bld, 3x3 mbld
- **Input**: Extern, Competition, Online battle, Remote

**WCA puzzles**
| Family | Subtypes |
|---|---|
| 3x3x3 | random state (WCA), random move, 3x3x3 for noobs, edges only, corners only, BLD Helper, Pattern Tool, 3x3 ft, Custom |
| 3x3x3 CFOP | PLL, OLL, last slot + last layer, last layer, ZBLL, ZBLLx2, COLL, CLL, ELL, 2GLL, ZZLL, ZBLS, EOLS, WVLS, VLS, cross solved, EOLine, EO Cross, easy cross, easy xcross |
| 3x3x3 Roux | 2nd Block, CMLL, LSE, LSE <M, U> |
| 3x3x3 Mehta | 3QB, EOLE, TDR, 6CP, CDRLL, L5EP, TTLL |
| 2x2x2 | random state (WCA), optimal, 3-gen, EG, CLL, EG1, EG2, TCLL+, TCLL-, TCLL, LS, No Bar, Easy |
| 4x4x4 | WCA, random move, SiGN, YJ, 4x4x4 edges, R,r,U,u, Last layer, ELL, Edge only, Center only |
| 4x4x4 Yau/Hoya | UD center solved, UD+3E solved, Last 8 dedges, RL center solved, RLDX center solved, RLDX cross solved, POLL, PPLL |
| 5x5x5 | WCA, SiGN, 5x5x5 edges |
| 6x6x6 | WCA, SiGN, prefix, suffix, 6x6x6 edges |
| 7x7x7 | WCA, SiGN, prefix, suffix, 7x7x7 edges |
| Clock | WCA, wca (old), WCA w/o y2, jaap, optimal, concise, efficient pin order |
| Megaminx | WCA, Carrot, old style, 2-generator R,U, last slot + last layer, random state, PLL, Last Layer, S2L |
| Pyraminx | random state (WCA), optimal, random move, L4E, 4 tips, No bar |
| Skewb | random state (WCA), optimal, random move, No bar, last layer |
| Square-1 | random state (WCA), CSP, PLL, face turn metric, twist metric |
| FTO | random state, random move, L3T, L3T+LBT, TCP, edges only, centers only, corners only, Diamond random state |

**Other puzzles**
| Family | Subtypes |
|---|---|
| 15 puzzle | random state URLD / ^<>v / Blank; random move URLD / ^<>v / Blank |
| 8 puzzle | random state URLD / ^<>v / Blank |
| LxMxN | 1x3x3 (Floppy), 2x2x3 (Tower), 2x3x3 (Domino), 3x3x4, 3x3x5, 3x3x6, 3x3x7, 8x8x8, 9x9x9, 10x10x10, 11x11x11, NxNxN, Mirror Blocks |
| Gear Cube | random state, optimal, random move |
| Kilominx | random state, Pochmann |
| Gigaminx | Pochmann |
| Crazy Puzzle | Crazy 3x3x3 |
| Cmetrick | Cmetrick, Cmetrick Mini |
| Helicopter Cube | Heli copter, Curvy copter, 2x2 Heli random move, 2x2 Heli by group |
| Redi Cube | random state, MoYu, random move |
| Dino Cube | random state, optimal |
| Ivy cube | random state, optimal, random move |
| Master Pyraminx | random state, random move |
| Pyraminx Crystal | Pochmann, old style |
| Siamese Cube | 1x1x3 block, 1x2x3 block, 2x2x2 block |
| Square | Square-2, Super Square-1 |
| Super Floppy, UFO (Jaap style), Icosahedron (Icosamate random move) | |

**Special**
| Family | Subtypes |
|---|---|
| 3x3x3 subsets | 2-gen R,U; 2-gen L,U; Roux-gen M,U; 3-gen F,R,U; 3-gen R,U,L; 3-gen R,r,U; Domino Subgroup; half turns only; last slot + last layer (old) |
| Bandaged Cube | Bicube, Square-1 /,(1,0) |
| Relays | lots of 3x3x3s, 234, 2345, 23456, 234567 relay (each also in a WCA version), Mini Guildford |

**Jokes**: 1x1x1, -1x-1x-1, 1x1x2, LOL, Derrick Eide.

**Scramble ⚙ (case filter)**: for subset scrambles (e.g. *CFOP → PLL*) the gear next to the type opens **Scramble Options**: a grid of every case (H, Ua, Ub, Z, Aa, Ab, E, F, Ga…) with a picture and checkbox, plus **Full / Clear** buttons and a "length" field. This is csTimer's version of "train selected cases". Option "Probabilities for training-scramble states": Actual / Equal / Random order.

Scramble bar extras: `last` / `next` links to step through scrambles; clicking the scramble does nothing, copies it, or advances to the next one (configurable).

### 2.4 Options dialog (all settings)

The dialog has a left tab list (global, display, color, timer, scramble, statistics, tools, virtual & bluetooth). Each section can be set globally or **"With session"** (a per-session override toggle on the section header). Buttons: OK, Reset, EXPORT.

**Global**
- Language
- Show advertisements
- Hide all elements when timing
- Use milliseconds
- Time format: `hh:mm:ss.XX(X)` / `mm:ss.XX(X)` / `ss.XX(X)`
- Auto export every 100 solves: Never / To File / With csTimer ID / With WCA Account / With Google Account / Alert Only
- Import non-latest data
- Hint messages in logo
- Show average label
- Show difference label: -Green+Red / -Red+Green / Normal / None

**Display**
- Zoom 70–150%
- Timer font: Random digital / Normal / Digital 1–5 / Roboto
- UI design: Normal / Material / Normal w/o shadows / Material w/o shadows / csTimer+
- UI style: Auto / Mobile / Desktop
- Scramble, Statistics and Tools panel styles: Normal / Flat
- Background image (None / Manual / 1 / 2 / 3 / upload) and its opacity 0–100
- Timer size 1–100
- Small font after the decimal point

**Color**
- Theme: Manual / Import-export / Random / Style 1–3 / Black / White / Style 6 / Solarized Dark / Solarized Light
- Individual colours: font, background, board, button, link, logo, logo background, PBs, timer
- Sticker colour schemes per puzzle: Cube, Pyraminx, Skewb, Megaminx, SQ1, Clock, 15 Puzzle, FTO, ICO

**Timer**
- Use mouse timer
- WCA inspection mode (5 choices), plus an icon when inspection is on
- Voice alert (none / male / female) and voice volume
- Add solves by (9 input methods)
- Unit when typing an integer: X, X.XX, X.XXX, X:XX, …, X:XX:XX.XXX
- Timer update rate
- Space hold time
- Multi-phase 1–10
- Stop/step timer by: Any key / Spacebar or letters / Spacebar
- Beep on phase
- Use Stackmat status info

**Scramble**
- Scramble size 5–50, or auto
- Monospaced font
- Limit scramble-area height
- Alignment: center / left / right
- Wrap: Balanced / Normal
- **Pre-scramble** orientation (24 orientations, e.g. `(UF)`, `(UR) y`, … `(FL) x y'`)
- Training pre-scramble (same 24)
- **Color neutral**: None / Single face / Double faces / Six faces
- Training-state probabilities: Actual / Equal / Random order
- Fast 4x4 scramble (non-official)
- Label key move(s)
- Action when clicking the scramble

**Statistics**
- Trim from the better side: 0 / 1 / 1% / 5% / 10% / 20% / 50% (median)
- Trim from the worse side: auto / same list
- Show summary before time list
- Show target time for session best
- Show **BPA** (best possible average) and **WPA** (worst possible average)
- Print scrambles, comments and dates in statistics
- Rename a session right after creating it
- **Create a new session when switching scramble type**
- Show sum
- Invert time list
- Enable session emptying
- Absolute index in report
- List 1 / List 2 type (average or mean) and length (3–1000)
- Show stats when clicking a solve number
- Custom statistical indicator
- Indicator presets: `mo3 ao5 ao12 ao100` / `… ao25 ao50 ao100` / `… up to ao10000` / Custom
- Enable multiple deletion

**Tools**
- Time distribution precision (Auto, 0.1 s … 100 s)
- Tools panel position: Bottom / Float / Top
- Show solution progressively
- Scramble image size 5–50
- Virtual-cube animation when clicking the scramble image
- Number of tools shown at once (1–4)
- Keyboard shortcuts
- Gesture control

**Virtual & Bluetooth**
- VRC base speed (tps): ∞ / 20 / 10 / 5 / 2 / 1
- Virtual cube orientation: UF / URF
- Multi-phase split detection: None / CFOP / CF+OP / CFFFFOP / CFFFFOOPP / Roux
- Bluetooth cube mode: Normal / Training / Continuous training
- Show virtual Bluetooth cube: None / Virtual / qCube / qLast / q2Look
- Cube orientation: auto or one of 24
- Mark scrambled after staying 2/3/4/5 s, Never, or "Correctly scrambled"
- Mark scrambled with spacebar
- Mark scrambled by doing `U4, R4…` or `(U U')2…`
- Beep when marked scrambled
- Reset Bluetooth cube on connect: Always / Prompt / Never
- Auto hardware error detection
- Keyboard layout for the virtual cube (qwerty / dvorak / colemak / other)

### 2.5 Sessions and the times list

- Session dropdown with 15 numbered sessions by default, plus **New..** and **Delete..**; `X` empties the session. Sessions can be renamed.
- Summary block shows `time / mo3 / ao5` with current and best values, `solve: n/total` (excluding DNFs), and the mean.
- List columns: `#`, time, ao5, ao12. PBs are highlighted in orange/red. The ⌕ icon filters or searches.
- **Click a time** opens the **Solve detail** dialog: copy 📋, `OK | +2 | DNF` penalty toggle, `X` delete, comment field, scramble, date/time, and buttons **OK**, **1-solve stat.**, **Retry** (re-do the same scramble).
- **Click an average cell** opens the **Round statistics** report. It is a text block ("Generated by csTimer on <date>", "avg of 5: 21.21", then a numbered time list where trimmed times are in parentheses, each followed by its scramble), with **OK / Export CSV / Copy** buttons.

### 2.6 Data import/export

- Login using a **WCA account**, then Import from / Export to the csTimer server.
- **Google account**: Import from / Export to Google.
- **File**: Import from file / Export to file (JSON).
- csTimer ID: import/export to the server with an ID.
- **Import session(s) from other timers**.
- Buttons: OK, "Export/import options only", "Export Accounts".

### 2.7 Tools panel (the "Function" dropdown, 18 tools)

| Tool | What it does |
|---|---|
| **Scramble Generator** | Batch-generate N scrambles with a numbering prefix (`1.`, `1)`, `(1)`, none); Generate / Download |
| **Confirm time** | Quick penalty bar for the last solve: OK / +2 / DNF / comment / scramble / date |
| **Statistics** | Session summary: solves/total, mean, total time spent, best/worst, current & best mo3/ao5/… with σ (standard deviation) |
| **time trend** | Line chart of times (with zoom `< >`) |
| **time distribution** | Histogram buckets (e.g. `16+ 1`, `<17 0/1`) with cumulative counts |
| **cross-session stats** | Filter by session name, date range (24 h / 7 d / 30 d / 365 d) and scramble type, then **Calc** |
| **Daily Statistics** | Per-day aggregates |
| **Reconstruct** | Smart-cube solve analysis by method (cfop, cfop%, roux, roux%, cfzb, cfzb%): inspection / execution / turns / TPS per step, over single / mo5 / mo12 / mo100 / all, viewed as step / cases / scatter |
| **Training Stat.** | Per-case stats for training scrambles (PLL / OLL / COLL / ZBLL / CLL): N, best, mean |
| **draw scramble** | 2D net image of the scrambled state (default tool) |
| **Solvers** | Solutions for the current scramble per face (D/U/L/R/F/B): Cross, EOLine, EOCross, Roux S1, 2x2x2 face, Cross + F2L, Roux S1 + S2, 2x2x2 + 2x2x3, EOLine + ZZF2L, 2x2x2, EO + DR, SQ1 S1 + S2, Pyraminx V, Pyraminx Top, Skewb Face, 3x3x3 General, 3x3x3 TwoPhase, EO DR HTR, 3x3x3 Pattern |
| **Bluetooth Cube** | Click to connect a smart cube; shows its state |
| **metronome** | BPM, volume, start, beep at chosen times |
| **Online Competition** | WCA login; weekly online comps; show anonymous |
| **Online battle** | Join a room with friends; rank / ELO / status / time |
| **Common Scramble** | Shared seed so several people get the same scrambles |
| **BLD Helper** | Letter scheme (Speffz / ChiChu / custom), buffer selection (UFR [C], UFL [D] … for corners; edge buffers too), "scrambler" text input, parity filter (even/odd), constraints (corners solved/any, edges solved/any). Generates memo/letter sequences for a scramble *(inferred)* |
| **stackmat** | Stackmat timer via microphone: status and device picker |

### 2.8 Things that make csTimer feel complete

- 24-orientation pre-scramble and colour neutrality.
- Per-session option overrides.
- BPA/WPA, custom trims, averages up to ao10000.
- Retry the same scramble; "Create new session when switching scramble type".
- Everything works offline in localStorage; optional cloud backup.

---

## 3. Strati Timer: full inventory

### 3.1 App shell

**Left sidebar**
- Logo
- **Avatar + Level + XP bar** (e.g. "Level 1, 1/1000 XP"); click the avatar to change it
- Nav: **Timer** (`/`), **Statistics** (`/stats`), **Battle** (`/battle`), **Training** (`/training`), **Profile** (`/profile`), and a ⚙ **Settings** modal
- "Report a problem", Instagram link, "Mobile app – coming soon" card, "Become VIP" card
- Footer: Privacy Policy, Terms, Legal Mentions
- The sidebar can be collapsed

**Top bar**
- 🔥 **streak counter**
- ◎ **Goals & Achievements**
- **Session ▾** pill containing: 📍 environment tag, 🧊 cube tag, ⚙ quick timer settings, ? help
- Top right: **Choose mode** and **Full screen**

**Mascot**: a fox with seasonal outfits and speech bubbles ("Hey! Ready to solve?"). It can be hidden.

### 3.2 Timer page

```
[🔥0][◎]     [Session 1 ▾ | 📍 🧊 ⚙ ?]                    [modes][⛶]
             ‹  D' F D2 F' R2 F2 U2 F L2 R2 ...  ›          ┌ Tools: [+][BT][♪]
 (⏱)                                                        ├ Statistics ▾
 (🤖)                    0.00                              │  single/ao5/ao12/ao100 cur/best
 (🎮)               Hold Space to start                     ├ Time List  mean
                                                            │  [ALL|+]  single  ao5▾
 [cube net]                                   🦊            └  …
```

- **Input mode** (left round buttons): **Timer** (keyboard) / **Bluetooth Cube** / **Virtual Cube**.
- Scramble with ‹ › for previous/next and a **cube-net** preview (flat or 3D).
- **Tools**:
  - **+** opens manual time entry ("type a time…" with DNF / +2).
  - **Bluetooth Timer** connects a BT timer.
  - **♪ Music** plays ambient loops (Calm Lofi, Coffee Shop, Rain, Fireplace) with a volume slider.
- **Statistics card**: single / ao5 / ao12 / ao100, current and best. The ▾ opens **Quick Stats Averages**: up to 10 rolling stats, each **Ao / Mo / Bo** of any size, set for *All Sessions* or *This Session Only*.
- **Time List**: mean, a filter toggle (ALL / +), columns single / ao5▾ (column selectable), a delete-all button, and click a row for solve detail.
- **Solve detail modal**: #index with ‹ › navigation, time, 🗑 delete, case picture (for training solves), "Add a note…", timestamp.
- **Bluetooth Cube mode**: 3D cube placeholder with **Connect Cube**; live **MOVES** and **TPS** panels; scramble moves highlight as you apply them on the cube.
- **Virtual Cube mode**: 3D cube driven by the keyboard. The overlay shows the key map (QWERTY/AZERTY); "Space = scramble automatically"; live TIME / MOVES / TPS / FRONT colour; buttons Reset Cube, Reset orientation, Keys, Transparent. The keymap matches csTimer's classic one:

```
1:S'  2:E   5:M   6:M   9:E'  0:S
Q:z'  W:B   E:L'  R:l'  T:x   Y:x   U:r   I:R   O:B'  P:z
A:y'  S:D   D:L   F:U'  G:F'  H:F   J:U   K:R'  L:D'  ;:y
Z:d   X:M'  C:u'  V:l   B:x'  N:x'  M:r'  ,:u   .:M'  /:d'
```

### 3.3 Header menus on the Timer page

- **Sessions modal**: Active / Archived tabs; new session name plus event picker; **Add**; drag to reorder; per-session rename ✏, archive 🗄, delete.
  - Events: 3×3, 2×2, 4×4, 5×5, 6×6, 7×7, 3OH, 3BLD, 4BLD, 5BLD, MBLD, Pyraminx, Megaminx, Skewb, Square-1, FTO, Clock, Gear Cube.
- **Environment tag** 📍: None / Home / Work / Comp / Outside / School / Add custom… (each solve is tagged, and stats can be split by environment).
- **Cube tag** 🧊: None / Add custom… (name your physical cubes; stats by cube).
- **Help (How it works)**: a keyboard cheat sheet plus a **Guided tour** button.

| Key | Action |
|---|---|
| Hold Space | prepare, release to start |
| Any key | stop and save |
| ← / → | previous / next scramble |
| D | last solve → DNF |
| 2 | +2 on last solve |
| Q | quick note on last solve |
| Delete / ⌫ | delete last solve |
| ↑ / ↓, Enter | move through the time list, open a solve |
| T | manual time entry (Enter submits, Esc/T exits) |
| A | music player |
| S | new session |
| Shift+1…9 | switch to session 1–9 |
| Shift+M | cycle Timer / Bluetooth / Virtual |
| Shift+S | **search algs** anywhere (e.g. "OLL 34", "PLL T", a BLD letter pair) |
| G | Goals & Achievements |
| ← / → in solve detail | previous / next solve |

  The help panel also defines the stats: Single = best solve; aoN = average of N, trimming best and worst; Mean = plain average; Best = all-time best of that stat in the session.

- **Choose mode** (top right):
  - **Playground**: a scratch session, "Not saved", with a Leave button.
  - **Focus Mode**: only the scramble and the timer, full screen.
  - **Content Mode**: only the time, for filming. Nothing is saved; double-tap resets.
  - **Countdown**: a big countdown (1, 3, 5, 10, 15, 20, 30 min, 1 h), ring or time-only display. Space pauses, R restarts, Esc leaves.
  - **Streaming**: an OBS/Streamlabs browser-source overlay with a transparent background. You pick Time / Scramble / Stats / Time list / 3D cube, size S/M/L, stats side, and top/bottom position. Quick picks are available.

### 3.4 Timer settings (⚙)

**Timer**
- Use Inspection (sound: Off / Classic / Bell / Buzz)
- Vibrations
- After a solve on phone: Gestures / Buttons
- **Timer Delay** (hold time, default 0.30 s, ± buttons)
- Decimals: 2 / 3
- Hide While Solving: Off / Time / Decimals
- **Multiphase Timing** with 2–10 phases
- Start with mouse click
- Scramble text size S/M/L
- Cube net Flat/3D
- Reset to defaults

**Timer Widgets**: stat cards under the timer, drag to reorder: Move (live move count, smart cube), TPS, Inspection, "vs last" (green if faster, red if slower). There is a master toggle for the widget column.

**Celebrations & fox**: hide level-up, streak and achievement pop-ups; hide the fox.

**Event Splits**: set goal splits per event and method so they can be compared with your real splits (from a BT cube or multiphase).
- 3×3: CFOP / Roux / LBL
- 4×4–7×7: Yau / Redux
- 3OH: CFOP
- 3BLD: Memo / Execution
- Megaminx: F2L / S2L / LL
- Each can be set for All sessions or This session.

**Cube style** (3D cube look): Classic black, Stickerless, Pastel, White body, Neon, Carbon. Centre logo: none or the Strati fox.

**Stream overlay**: same as the Streaming mode.

### 3.5 Global Settings modal (sidebar ⚙)

The left nav lists: Timer settings, Language, Theme, Cube style, Strati wardrobe, Timer Widgets, Event Splits, Quick Stats Averages, Stream overlay, Celebrations & fox, Privacy, Account, Notifications, Email Preferences, Support & about.

- **Language**: English, Français, Italiano, Español. Cubing terms stay in English.
- **Theme**: 8 accent colour swatches (purple, pink, orange, yellow, green, blue, black, white).
- **Strati wardrobe**: fox hat (None / Beanie / Cap) and top (None / T-shirt / Vest / Jacket / Strati shirt). Seasonal outfits override these.
- **Privacy**: "Visit statistics" toggle (anonymous analytics).
- **Account**: email, account ID, change username, change password.
- **Notifications**: sound for social notifications.
- **Email preferences**: product news, feature announcements. The Danger Zone holds **Delete Account**.
- **Support & about**: report a problem, Instagram, legal links.

### 3.6 Goals & Achievements (◎)

- **Goals tab**: today's progress ring (x/y goals), a "Resets in 13h 56m" countdown, and **Create a goal**.
  - A goal is: pick an **event** (3×3 … Gear Cube) **or a training tool** (OLL, PLL, F2L, ZBLS, ZBLL, BLD Corners, BLD Edges, Cross, XCross, XXCross, PLL Recognition, OLL Prediction, F2L Prediction, 2×2 Ortega, 2×2 CLL, 2×2 EG-1, 2×2 EG-2), a **count** (e.g. 10), and a **duration** (Today / 7 / 14 / 30 days).
  - There is also a calendar view and a "Next achievement" teaser.
- **Achievements tab** (with XP rewards):

| Achievement | Requirement | XP |
|---|---|---|
| First Steps | first solve | 20 |
| Getting Consistent | 3-day streak | 30 |
| Week Warrior | 7-day streak | 60 |
| Century Club | complete an Ao100 | 100 |
| Explorer | 5 different events | 50 |
| Smart Solver | solve with a smart cube | 30 |
| Grinder | 500 solves | 75 |
| Marathoner | 1,000 solves | 150 |
| Legend | 10,000 solves | 400 |
| Titan | 100,000 solves | 800 |
| Night Owl | solve 00:00–05:00 | 20 |
| Early Bird | solve 05:00–07:00 | 20 |
| On Fire | beat best single 3× in one session | 60 |
| Sub-60 … Sub-5 (3×3 single) | 60/50/40/30/20/10/9/8/7/6/5 s | 15/20/25/35/45/100/120/140/170/210/260 |
| Weekend Warrior | solve Sat and Sun | 30 |
| The Comeback | solve after a week away | 40 |
| Blindfolded | first successful BLD | 50 |
| Mind's Eye | 10 successful BLDs | 100 |

- Levels run in steps of 1000 XP. XP is also earned per solve and per training rep (XP went 0 → 1 after a drill attempt).

### 3.7 Statistics page (`/stats`)

- A header card: total solves, best single, mean, Ao5/Ao12/Ao100 (current and best).
- **Event Splits** card (3×3 · CFOP) with "Add a goal" and settings/info icons.
- Time list.
- **By Device**, **By Environment** and **By Cube** breakdowns (donut charts).
- **Time Trend** line chart and **Time Distribution** histogram.
- **Training time** (today / week / month / year / all time, daily average over the last 30 days; counts all events and drills, and breaks over 10 min don't count), with a share button.
- VIP extras (from the VIP table): solves per day, by hour, by weekday, smart-cube analysis, performance profile, battle stats, "Strati Wrapped" (weekly / monthly / yearly), compare stats.

### 3.8 Training hub (`/training`): the important part

The page has six main cards and a **Challenges** list. On the right is the **Strati Algs** library panel.

#### 3.8.1 Strati Algs library (case counts per set)

| Puzzle | Sets |
|---|---|
| 3x3 / CFOP | F2L 41, Advanced F2L 42, OLL 57, PLL 21 |
| 3x3 / ZB | ZBLS 302, ZBLL 472 |
| 3x3 / 3OH | 3OH OLL 57, 3OH PLL 21 |
| 3x3 / BLD | **Corners 378**, **Edges 440** (3-style letter pairs) |
| 2x2 | Ortega 13, CLL 40, EG-1 40, EG-2 40 |
| 4x4 | Parity 2, L2E 6 |
| 5x5 | Parity 1, L2C 19, L2E 27 |
| 6x6 | Parity 3 |
| 7x7 | Parity 2 |
| Pyraminx | L4E 37, LL 5 |
| Megaminx | 2-look OLL 19, 2-look PLL 20, OLL 168, PLL 151 |
| Skewb | NS (Sarah Adv) 131, EG-2 136 |
| SQ1 | Cubeshape 64, Parity 5 |
| FTO (Bencisco) | 3-look L3T 18, 2-look L3T 28, 1-look L3T 179 |

Each set card shows `learned / total` and a progress bar. There is also "Share these algs".

#### 3.8.2 Alg set page (e.g. `/training/set/PLL`)

- Header: back, name, progress `0/21 — 0%`, and icons for share, settings, 3D/cube view, and PDF/sheet.
- **Filter ▾**: status (All / ✓ Learned / ~ Learning / ? Unknown) plus **group chips** (PLL: All, Adjacent Swap, Edge Permutation, Opposite Swap).
- Buttons **Train**, **Recognize**, **Notations**.
- **Case grid**: each card shows a status badge (TO LEARN / …), case image (top view with side stickers and arrows for PLL), name, and Median / Best / Recog / Solves.
- **Case detail modal**:
  - Title (e.g. "PLL Aa"), status chip, Share.
  - Viewer tabs **2D / 3D / ?**.
  - **Alg** plus **Setup** (the inverse, to set the case up on a real cube).
  - Stats: In solves, Median, Recognition, Best, Train avg, Train best.
  - Status buttons **✓ LEARNED / ~ LEARNING / ? UNKNOWN**.
  - **ALGORITHMS** list: the main alg is tagged MAIN; alternatives follow; ★ marks favourites; rows can be dragged to reorder; **+ Add alg**.
  - ‹ › moves to the previous/next case.

**BLD set page (`/training/set/BLD_Corners`)**
- "UFR buffer · 378 pairs", progress, tabs **Pairs / Parity**, Filter.
- **Letter strip A–X**: each letter shows its sticker location (A=UBL, B=UBR, C=Buffer, D=UFL, E=UBL, F=UFL, G=DFL, H=DBL, I=UFL, J=Buffer, K=DFR, L=DFL, M=Buffer, N=UBR, O=DBR, P=DFR, Q=UBR, R=UBL, S=DBL, T=DBR, U=DFL, V=DFR, W=DBR, X=DBL). Buffer letters are greyed out.
- Pick a letter to list all pairs starting with it. Each pair card shows `AB UBL → UBR` and 1–3 **commutators in bracket notation**, e.g.

```
AB  [Lw': [U, R' D2 R]]      alt: [R' B' R: [R D R', U']]   [R' D R U: [U, R' D' R]]
AD  [R' U2 D': [R' D R, U]]
AG  [R' D R, U2]
AH  [U: [U2, R D' R']]       alt: [U2, L' D' L]   [y': [R D2 R', U2]]
```

- Header button **3BLD Letter Scheme** opens the editor (below).

#### 3.8.3 Train vs Drill (`/training/train`)

Top toggle: **Train** ("Cases & recognition") vs **Drill** ("Speed & repetition").

**Train**
- Intro: "Train scrambles into a real case first, so you recognize it yourself before executing — closer to a real solve, and slower by design."
- Puzzle tabs: 3x3, 2x2, 3BLD, 4x4, 5x5, 6x6, 7x7, Pyra, Mega, Skewb, SQ1, FTO.
- 3x3 subsets: F2L, OLL, PLL, ZBLS, ZBLL, Last Layer, LSLL, 3OH OLL, 3OH PLL.
- Counter `0 / ∞`, with a round length of **∞ or 50**.
- A **full random-looking 20+ move scramble** that lands on a case from the selection *(inferred: random-state scramble whose solved state is "case + random AUF")*.
- Timer: hold Space.
- **Hint bar** ("Click or press H to reveal a hint"). Each press reveals more: the case name/picture ("#T T-perm"), then the alg **one move at a time** (`R • • • • • • …`).
- **Case selector** (cube icon, bottom right): "Practice which PLL?". Full PLL (21) / Adjacent Swap (12) / Edge Permutation (4) / Opposite Swap (5); expand a group to toggle single cases; then "Confirm · N cases".
- Right side: Statistics (single / ao5 / ao12 with an ALL / + filter), **Choose device** (+ manual, Bluetooth, timer), Time List ("Train a case to see its stats here").

**Train → 3BLD**
- Sub-tabs **Corners / Edges**.
- Scramble is a full scramble where only corners (or edges) are scrambled.
- Hint (H) reveals progressively: first the **memo letter pairs** (e.g. `PA OU ND`), then each pair with its commutator:

```
PA  [U2, R' D' R]
OU  [U' R2: [D, R U R']]
ND  [U' R': [R' D' R, U2]]
```

**Drill**
- Intro: "Drill shows you one specific case directly — a picture, or live on a connected smart cube — so you can jump straight to executing the algorithm. No scrambling and no recognition step; just the case, repeated."
- 3x3 subsets: F2L, OLL, PLL, ZBLS, ZBLL. Progress is `0/21` (every selected case once per round).
- A big case picture with its name (#Ab, "A-perm (b)"). **Start** button or Space.
- Flow is continuous: Space stops the current case and **immediately starts the timer on the next case**. **Quit** ends the round.
- **Round Complete** dialog: "PLL — 1/21 cases", Mean / Best / Worst (with case names), a per-case list, then:
  - **Exit**, **Go again**
  - **Repeat worst time**
  - **Repeat slower than avg**
  - **Choose cases…**
  - (Space to go again, Esc to exit)
- Tools: smart cube connect, fullscreen.

**Drill → 3BLD**
- Shows a **letter pair** in large type (e.g. "FS"). You execute that commutator from memory (on a solved cube you'd do the pair's comm and its inverse *(inferred)*). Hint with H.
- A **letter filter row** (All, A, B, D, …, X) drills only pairs that start with that letter. Count `0/378`.
- ▦ opens the **3BLD Letter Scheme** editor:
  - Corners / Edges tabs.
  - Orientation: **Top** colour ▾ / **Front** colour ▾.
  - Unfolded net with an editable letter on every sticker (Speffz default). The buffer is highlighted.
  - **Reset to default**, **Save**.

#### 3.8.4 Recognition (`/training/recognition`): 8 trainers

| Trainer | URL | Mechanic |
|---|---|---|
| **Cross** (Beginner) | `/training/cross` | Scramble plus a 2D net. "Plan it, solve it — did you get it?" Answer **Got it / Not yet** (← / → keys). **Reveal solution** shows the optimal cross (e.g. `x2 y U F B' R2 D R F`, "7 MOVES"). **Difficulty 1–8** = maximum optimal moves, or a 🔗 "any" option. **Cross colour**: White/Yellow/Green/Blue/Red/Orange (scramble always shown white top, green front; you reorient). **Train / Time** toggle: Time mode = timed with **2 splits** (plan, then execute) and its own time list. Tools: smart cube, **print**, help, fullscreen. Results panel shows success rate |
| **XCross** (Int/Adv) | `/training/xcross` *(inferred)* | Same as Cross, but cross + 1 pair |
| **XXCross** (Adv) | | Cross + 2 pairs |
| **F2L Predicter** (Int/Adv) | `/training/pair-predictor` | BEFORE and AFTER 3D cubes plus an alg (e.g. `R U2 R'`). "Is the After cube really where the pair lands?" **Yes / No** (← / →, Space for next). Options: **Slot** FR/FL/BL/BR; **Algs** Basic / F2L cases; round ∞ or 50. Wrong answers show an explanation plus a **SETUP scramble** to reproduce the case. Answers log shows ✓/✗ with response time |
| **Free Pair** (Int/Adv) | `/training/free-pair` | "Insert the Green-Orange pair to make the Green-Red pair a free pair": 3 alg choices (keys 1/2/3). 3D cube with **floating mirrored back faces**. Streak and best counters, history. ⚙ sets cube orientation (Top / Front colour) |
| **OLL Predicter** (Int/Adv) | `/training/oll-predictor` | BEFORE (pair about to be inserted) and AFTER (resulting OLL). "Does this alg really leave the OLL shown?" Yes / No |
| **3BLD Letter Scheme** (Beg/Int) | `/training/letter-scheme` | Corners / Edges. **Name the letter**: a highlighted sticker on a 3D cube, click the letter from an A–X grid (buffer letters excluded). **Place the letter**: shown a letter, rotate the cube (arrows) and click the sticker, then Confirm. Shows the buffer ("UFR (C J M)") and a **Change** button. Streak and history |
| **PLL Recognition** (Int/Adv) | `/training/pll-recognition` | **Two-sided** recognition. View 2D / 3D; **Difficulty 1** = answer the letter family (A E F G H J N R T U V Y Z); **Difficulty 2** = exact case (Aa, Ab, … Z), **84 rounds** (21 × 4 angles); orientation selector. Keyboard answers (type the letter). Timer per answer, Quit, Tips, History |

#### 3.8.5 Comp Sim (`/training/comp-sim`)

- Intro: "always-on 15-second inspection… use or connect a Stackmat or smart timer".
- **Select Events** (multi-select): NxN 3×3–7×7, 3OH, 3BLD, 4BLD, … (the list scrolls).
- Format: **Ao5** by default, **Bo3** for 6×6/7×7, **Bo5** for 3BLD.
- Screen shows the event chip, scramble, "Round 1 · Solve 1/5", timer, net, Statistics (single, ao5), and a time list with delete.
- Header icons: Bluetooth, checklist, help, fullscreen.

#### 3.8.6 Reconstruction (`/training/reconstruction`)

- **Featured list**: "3x3 · WORLD RECORD" card (time, solver, method, date, scramble) plus more famous solves. ⚲ **Suggest** button.
- **Viewer**:
  - Time, solver, method, puzzle; **Video** link; **Share**.
  - Scramble and a 3D cube (‹ › step, fullscreen).
  - **Playback scrubber** with ⏮ ▶ ⏭, a `0/38` move counter, and speed **0.1× / 0.25× / 0.5× / 1× / 2×**.
  - **Reconstruction** table by step (Inspection, Cross, F2L, ZBLL…), each with moves, `// comments` and a move count.
  - **TOTAL** "36 moves · 13.0 TPS".
  - "Other solves" by the same solver.
- **Builder** ("Build a Reconstruction"):
  - Scramble input with **Set**, **Random**, **Copy**.
  - 3D cube with front-colour rotate.
  - A move editor ("R U R' U… (/ for triggers)") with undo/redo/reset and **Enter**.
  - **Cross solver suggestions per colour**: White cross, Yellow cross, … (carousel), three 6-move solutions each.
  - Per Strati's description: "It names the cases you used and times each phase as you go".

#### 3.8.7 Write My Algs (`/training/write-algs`)

- "Your sheet: Capture, organise and export the algs you use." A **Sheet (n)** counter.
- Two ways in: **Write Manually** (type an alg or pick a case) and **Connect your smart cube** (record moves live).
- Library browser: puzzle tabs (3x3, 2x2, 3BLD, 4x4–7x7, Pyraminx, Megaminx, FTO); set chips; search; "Add all"; per-row **+**.
- **PDF preview** pane plus **Export PDF**. "Saved on this device" (localStorage).

#### 3.8.8 Coaching (`/training/coaching`)

- **My Students**: request a coach badge, then invite students.
- **My Coaches**: an accepted coach sees all your sessions and solves and can comment.
- **Training Plans**: "New plan" (name, **Calendar** = algs on real dates, or **Day by day** = Day 1, Day 2…).
- **My Goals** (assigned by coaches) and **Comments from your coaches**.

#### 3.8.9 Challenges

| Challenge | Details |
|---|---|
| **Relay** (`/training/relay`) | Pick events **in order** (click order is numbered: 2×2 ①, 3×3 ②, 4×4 ③…), or "All events". Events: 3×3…7×7, 3OH, 3BLD, 4BLD, 5BLD, Pyraminx, Megaminx, Skewb, Square-1, FTO, Clock, Gear Cube. Timing: **Split each puzzle** or **One time for all**. Continue (n) |
| **Speed FMC** (`/training/speed-fmc`) | Two players, the same scramble, a **chess clock**. Make one move, then tap your half of the screen (Space = left, Enter = right). First to solve wins unless they ran out of time. With or without smart cubes. 1/2/3/5/10 min each |
| **PLL Attack** (`/training/pll-attack`) | All 21 PLLs back to back on a solved cube, timed. The sequence is shown as a chain of case images (Hide; **Change the order**). Its own stats (single / ao5 / ao12 / ao100). No XP or streak |
| **TPS Challenge** (`/training/tps-challenge`) | Requires a BT cube. Pick 10 s / 30 s / 1 min / 2 min / 5 min and turn as fast as possible. Best TPS is saved per duration |

### 3.9 Battle (`/battle`)

- **Competitions**: weekly and monthly online comps, one attempt per round, global leaderboard ("View competitions").
- **Local Battle**: two players, one device. Choose an event, **Basic / 3 Rounds / 5 Rounds**. Split screen with each player's name (editable), input device (Stackmat / BT cube icons), score, and a "Ready? (Space)" / "Ready? (Enter)" button. Shared scramble plus net.
- **Local Battle Wireless**: two devices, no account. **Create** generates a QR code; **Join** scans it with the camera *(inferred: WebRTC with QR signalling)*. Event and rounds are set by the creator.
- **Online Battle**: Create Room (name, puzzle, optional password) / Join Room. Up to 5 people.
- Stats strip: Wins, Losses, Battles (this month), Win Rate (ring), Best Time; plus Recent Battles.

### 3.10 Profile (`/profile`)

- Tabs: **My Profile / Friends / Leaderboard**; user search; 🔔 notifications.
- Profile card: username, "Playing since", level/XP, **Connect WCA account**, user ID, Log out, ⚙.
- **My Cubes** (per event, add cube names), **Personal Records** (with Compare), **Achievements** badge grid, **Algorithms** progress cards (OLL 0/57, PLL 0/21, ZBLL 0/472, F2L 0/41, Adv. F2L 0/42, ZBLS 0/302).
- Time List (current session), Links.
- **Public profile sharing**: Everyone / Friends / Only me, with per-section toggles (Alg learned, Session time, Personal records, Pinned solve).
- Friends list; Friends leaderboard (All time / This month / This week).

### 3.11 VIP (what they plan to charge for after 2027)

| Feature | Free | VIP |
|---|---|---|
| Timer & scrambles, basic stats, smart cube, virtual cube, battles | ✓ | ✓ |
| All alg sets (CFOP, ZB, 3-style 3BLD, 2×2) | ✓ | ✓ |
| All training (Drill, Train, Recognition, Trainers, Challenges) | Limited | Unlimited |
| Event splits, share cards, profile sharing | ✓ | ✓ |
| Coaching | Limited | Unlimited |
| Compare stats, detailed analytics (device / env / cube / per day / hour / weekday), smart cube analysis, performance profile, battle stats, Strati Wrapped | — | ✓ |
| Custom themes | Purple / black / white | Every colour |
| Write My Algs, streak protection, ambient sounds, journaling, environment & cube tags, mascot outfits, stream overlay, 3D cube styles & logo | — | ✓ |
| Timer widgets | Move, TPS | + Inspection, vs last |
| Turn off the game side (level-up / streak pop-ups) | — | ✓ |

Plans: Monthly / Yearly, "coming soon". "Until the end of 2027 there is nothing to pay."

---

## 4. Side-by-side feature matrix

✅ = has it, ➖ = partial, ❌ = no.

| Feature | csTimer | Strati | Build priority for you |
|---|---|---|---|
| Spacebar timer, hold delay, inspection | ✅ | ✅ | **P0** |
| WCA random-state scrambles (all WCA events) | ✅ | ✅ | **P0** (3×3 first) |
| Exotic puzzles / joke scrambles | ✅ (huge) | ❌ | low |
| Sessions (create / rename / delete / archive / reorder) | ✅ | ✅ | **P0** |
| +2 / DNF / comment / delete / retry scramble | ✅ | ✅ (no retry seen) | **P0** |
| aoN/moN/boN, configurable, BPA/WPA, σ | ✅ | ➖ (no BPA/WPA seen) | **P0/P1** |
| Time trend, distribution | ✅ | ✅ | P1 |
| Cross-session / daily stats, by device/env/cube | ➖ | ✅ | P2 |
| Import/export JSON (csTimer format compatible) | ✅ | ? | **P1**, so you can import your csTimer history |
| Cloud sync / accounts | ✅ (optional) | ✅ (required) | P3 (local-first is fine) |
| Multiphase splits | ✅ | ✅ | P2 |
| Subset scrambles with case filter (PLL/OLL/ZBLL…) | ✅ | ✅ | **P0 for the trainer** |
| Alg library with statuses (learned / learning / unknown) | ❌ | ✅ | **P0 for the trainer** |
| Per-case stats (median / best / recog / count) | ➖ (Training Stat.) | ✅ | **P1** |
| Train mode (scramble into case, progressive hints) | ➖ | ✅ | **P0** |
| Drill mode (picture → execute, continuous, repeat worst) | ❌ | ✅ | **P0** |
| 3BLD: letter scheme editor | ➖ (BLD helper) | ✅ | **P0** (you want BLD) |
| 3BLD: memo generation for a scramble | ✅ (BLD helper) | ✅ (hints) | **P0** |
| 3BLD: comm library (378 corner / 440 edge pairs) | ❌ | ✅ | **P0** |
| 3BLD: letter-pair drill with filter | ❌ | ✅ | **P0** |
| 3BLD: letter-scheme quiz (name / place) | ❌ | ✅ | P1 |
| Cross / XCross trainer with optimal solution and difficulty | ➖ (Solvers) | ✅ | P1 |
| F2L / OLL prediction, Free Pair quiz | ❌ | ✅ | P2 |
| PLL recognition (2-sided, timed) | ❌ | ✅ | P1 |
| Comp sim | ❌ | ✅ | P2 |
| Reconstruction viewer / builder | ➖ | ✅ | P3 |
| Personal alg sheet → PDF | ❌ | ✅ | P2 |
| Virtual cube (keyboard) | ✅ | ✅ | P2 |
| Bluetooth smart cube | ✅ | ✅ | P3 |
| Stackmat via mic | ✅ | ✅ | P3 |
| Battles / online comps / friends | ✅ | ✅ | skip for a personal app |
| Gamification (XP, streaks, achievements, goals) | ❌ | ✅ | P3 (goals + streak are cheap and motivating) |
| Themes / fonts / colour schemes / colour neutrality | ✅ | ✅ | P2 |
| Focus / countdown / content / streaming modes | ❌ | ✅ | P3 |
| Metronome, ambient music | ✅ / ❌ | ❌ / ✅ | low |

---

## 5. Blueprint for building your own

### 5.1 Suggested stack (local-first, no subscription)

- **Frontend**: React + TypeScript + Vite (or SvelteKit). The whole app can be a PWA that works offline.
- **Storage**: IndexedDB (via Dexie.js) for solves, sessions, case progress and settings. JSON export/import for backups.
- **Scrambles**: **cubing.js** (`cubing/scramble` gives WCA random-state scrambles for every WCA event in a web worker; `cubing/twisty` gives a 2D/3D cube player and alg viewer; `cubing/bluetooth` connects GAN, GoCube, Giiker and MoYu smart cubes). Alternatives: csTimer's own scramblers (open source, GPL-3.0) or min2phase for 3×3.
- **Charts**: uPlot or Chart.js.
- Optional sync later: Supabase or PocketBase (self-hosted).

> Licensing: csTimer's source (github.com/cs0x7f/cstimer) is **GPL-3.0**. If you copy its code, your app must be GPL too. cubing.js is MPL-2.0 (or GPL). For a personal app this doesn't matter much; it does if you publish. Don't copy Strati's alg text, images or branding wholesale. Build your alg database from public sources (SpeedCubeDB, Alg.cubing.net, BLD comm sheets), using your own preferred algs.

### 5.2 Data model (sketch)

```ts
type Penalty = 'OK' | '+2' | 'DNF';

interface Session {
  id: string; name: string; event: EventId;   // '333','222','333bf',...
  order: number; archived: boolean;
  settingsOverride?: Partial<Settings>;        // csTimer "with session"
  createdAt: number;
}

interface Solve {
  id: string; sessionId: string;
  timeMs: number;              // raw
  penalty: Penalty;
  scramble: string;
  scrambleType: string;        // '333' | 'pll' | 'zbll' | 'bld-corners' ...
  splits?: number[];           // multiphase / BT cube phases
  moves?: Move[];              // smart/virtual cube move log with timestamps
  comment?: string;
  tags?: { env?: string; cube?: string; device?: 'kbd'|'stackmat'|'bt'|'virtual' };
  caseId?: string;             // for training solves
  mode?: 'normal'|'train'|'drill'|'compsim'|'relay';
  createdAt: number;
}

interface AlgCase {
  id: string;                  // 'PLL-Aa', 'BLD-C-AB'
  set: string;                 // 'PLL','OLL','ZBLL','BLD_Corners'
  group?: string;              // 'Adjacent Swap', first letter, ZBLL subset...
  name: string;
  setup: string;               // alg that creates the case from solved
  algs: { alg: string; main?: boolean; fav?: boolean }[];
  image?: string;              // or rendered from setup
}

interface CaseProgress {
  caseId: string;
  status: 'unknown'|'learning'|'learned';
  times: number[];             // drill/train times
  recogTimes: number[];
  correct: number; wrong: number;
  lastSeen: number;
  // SRS fields (optional): ease, interval, due
}

interface LetterScheme { corners: Record<StickerId,string>; edges: Record<StickerId,string>;
                         cornerBuffer: StickerId; edgeBuffer: StickerId; top: Color; front: Color; }
```

### 5.3 Statistics rules (WCA / csTimer conventions)

- **Single**: best non-DNF time. +2 adds 2000 ms.
- **mo3 / mean**: plain mean. Any DNF makes it DNF.
- **aoN**: sort the N times, remove the best `k` and worst `k`, mean of the rest.
  - WCA ao5 uses k=1. csTimer uses `k = ceil(N × 5%)` by default for larger N (ao12 → 1, ao100 → 5). Make the trim % configurable (csTimer offers 0/1/1%/5%/10%/20%/50%).
  - A DNF counts as the worst time. If DNFs > k, the average is DNF.
- **Current aoN** = the last N solves; **best aoN** = the minimum over every sliding window. Compute it incrementally to stay fast with 10k+ solves.
- **BPA / WPA** (for an ao5 in progress after 4 solves): BPA = the average if the 5th solve is the best possible (0); WPA = the average if the 5th is DNF.
- **σ** = standard deviation of the counted times.
- **Distribution**: bucket by a configurable width. **Trend**: rolling aoN lines plus singles.

### 5.4 Train mode: generating a "scramble into a case"

1. Pick the case: random from the selected set, weighted (Actual probability, Equal, or "focus on slow/unknown").
2. Build the target state: `solved ∘ inverse(case.setup)` plus a random **AUF** (and, for PLL, a random pre-AUF).
3. Generate a scramble that **produces that exact state**: run a two-phase solver (Kociemba/min2phase, or the cubing.js internal solver) on the target state and invert the solution. This gives a 20-ish-move "real-looking" scramble, as in Strati's Train mode and csTimer's subset scrambles. (Easiest route: csTimer's scrambler already does this for PLL/OLL/ZBLL/etc. with case filters.)
4. **Hints**: level 1 = case name and picture; levels 2…n = reveal the main alg one move at a time.
5. Record time, `caseId` and whether a hint was used.

**Drill mode**: no scramble. Show the case image (rendered from the setup alg, e.g. with `twisty-player` top-down "LL" stickering). Space toggles; stopping saves and **immediately starts the next case**. At the end show the Round Complete summary with *Repeat worst*, *Repeat slower than average* and *Choose cases*.

### 5.5 3BLD trainer (the part you care about most)

**Letter scheme**: a sticker map for 24 corner stickers and 24 edge stickers. Default Speffz:

```
Corners (Speffz):  U: A B C D   L: E F G H   F: I J K L   R: M N O P   B: Q R S T   D: U V W X
                   (each face listed clockwise from its top-left sticker)
Edges  (Speffz):   same letter layout per face, edge stickers.
Default buffers:   corners UFR (C/J/M), edges UF (C/I)
```

Make it editable on an unfolded net, as Strati does, with orientation (top/front colour) and buffer selection (csTimer's BLD Helper lists every buffer choice).

**Memo generation** (for Train → 3BLD hints and for checking your memo):
1. Read the scrambled cube state (simulate the scramble on a sticker model).
2. Corners: start at the buffer and follow the cycle. Write the letter of the sticker in the buffer's target position, go to where that piece belongs, and repeat. When the cycle returns to the buffer piece, **break into** a new cycle (choose the first unsolved piece in a preferred order). Handle **twisted corners** and **flipped edges** separately. Output pairs `PA OU ND…`. An odd letter count means **parity**.
3. Edges: same, with edge stickers.
4. Options: corners-only / edges-only scrambles (Strati's Corners/Edges; csTimer's "edges only" / "corners only" plus parity and solved/any constraints).

**Comm library**: 378 corner pairs (21 × 18 non-buffer, non-same-piece pairs for a UFR buffer) and 440 edge pairs (22 × 20 for UF). Store each as a pair id → list of commutators in bracket notation `[A: [B, C]]`.
- Write a **commutator expander**: `[A, B] = A B A' B'` and `[A: B] = A B A'`. You need it to verify comms (apply to a solved cube and check that exactly the 3-cycle happens) and to animate them.
- Source comm sheets: Max Hilliard's, Eli Jay's, or the commonly shared UFR/UF 3-style sheets. Or generate comms yourself with a small search, since 3-style comms are 8–10 move searches over `[A: [B, C]]` shapes.

**3BLD drills to build**
- **Letter-pair drill**: show "FS" big, time execution. Filter by first letter, mark learned per pair, repeat worst.
- **Letter-scheme quiz**: "name the sticker" (highlight a sticker on the 3D cube, answer with a letter) and "place the letter" (click the sticker).
- **Memo trainer**: corners/edges-only scramble, timed memo phase then execution phase (Strati's Event Splits do Memo/Execution for 3BLD). Then reveal the correct memo and the comms.
- Optional: **letter-pair images** (word/image per pair) for memo practice.

### 5.6 Recognition trainers (cheap to build once you have a cube model and renderer)

- **PLL recognition**: render 2 sides (2D or 3D) of a random PLL × random AUF × random y-rotation. Answer with letter keys. Difficulty 1 = family (A/G/J…), 2 = exact case. Track time to answer and accuracy.
- **Cross trainer**: generate scrambles whose optimal cross length is exactly *n* (rejection-sample random-state scrambles, compute optimal cross with a small IDA* search; cross for one colour is a 190,080-state problem, so BFS tables are cheap). Show "Got it / Not yet" and reveal the optimal solution. Same for XCross/XXCross with bigger tables or IDA*.
- **F2L/OLL predictor, Free Pair**: generate a state, apply an alg, show before/after, and ask yes/no or multiple choice. Half the questions use a wrong "after" image.

### 5.7 Smart cube / virtual cube

- **Virtual cube**: use the keyboard map in §3.2 (it's the de-facto standard). Detect "solved", count moves, compute TPS, and auto-start the timer on the first move after scrambling.
- **Bluetooth**: Web Bluetooth (Chrome/Edge, not Firefox or iOS Safari). `cubing/bluetooth` already speaks GAN / Giiker / GoCube / MoYu protocols. csTimer's source has the most complete protocol set (GAN v2/v3/v4, MoYu, QiYi, Giiker). Features: track scramble progress (highlight applied moves as Strati does), auto-start on the first move after a correct scramble, auto-stop on solved, phase splits (cross / F2L pairs / OLL / PLL) from the move stream.
- **Stackmat**: decode the audio signal from the mic (csTimer's `stackmat.js` is a reference).

### 5.8 UX details worth copying

- From Strati:
  - Keyboard shortcuts (D = DNF, 2 = +2, Q = note, Delete = remove last, ← / → scramble, Shift+1–9 sessions, Shift+S alg search).
  - "vs last" diff.
  - Round Complete with repeat-worst.
  - Progressive hints.
  - Status chips per case.
  - Focus mode.
  - Environment/cube tags.
- From csTimer:
  - Retry the same scramble.
  - Per-session settings.
  - Pre-scramble orientation and colour neutrality.
  - BPA/WPA.
  - Exportable round report text.
  - New session when changing scramble type.

---

## 6. Suggested build order

**Phase 1: Usable timer (replaces csTimer for daily use)**
1. Spacebar timer with hold delay, optional 15 s inspection, +2/DNF, keyboard shortcuts.
2. 3×3 random-state scrambles (cubing.js) plus a 2D net preview. Previous/next/retry scramble.
3. Sessions in IndexedDB; time list; solve detail (penalty, comment, delete, copy).
4. Stats: single, mo3, ao5, ao12, ao100 (current/best), mean, σ, BPA/WPA.
5. JSON export/import (also **import csTimer export files** to bring your existing history over).

**Phase 2: Alg trainer core (the Strati part)**
6. Alg database (PLL, OLL, F2L, then ZBLL) with setup algs, groups, and your chosen algs.
7. Alg set page: case grid, status (unknown/learning/learned), case detail with alternatives and setup.
8. **Train mode** (scramble into the selected cases, progressive hints) and **Drill mode** (continuous, round summary, repeat worst/slow).
9. Per-case stats.

**Phase 3: Blindfolded**
10. Letter scheme editor plus buffers.
11. Memo generator, corners/edges-only scrambles, BLD Train with hint (pairs → comms).
12. Comm library (378 + 440), letter-pair drill with filters, learned status.
13. Letter-scheme quiz; memo/execution split timing.

**Phase 4: Extras**
14. PLL recognition trainer, cross/xcross trainer with optimal solutions.
15. Charts (trend, distribution, per-day), goals and a streak.
16. Virtual cube, then Bluetooth smart cube.
17. Comp sim, relay, alg sheet → PDF, themes, focus/countdown modes.

---

*Appendix: Strati URLs observed:* `/`, `/stats`, `/battle`, `/training`, `/training/set/PLL`, `/training/set/BLD_Corners`, `/training/train`, `/training/recognition`, `/training/cross`, `/training/pair-predictor`, `/training/free-pair`, `/training/oll-predictor`, `/training/letter-scheme`, `/training/pll-recognition`, `/training/comp-sim`, `/training/reconstruction`, `/training/write-algs`, `/training/coaching`, `/training/relay`, `/training/speed-fmc`, `/training/pll-attack`, `/training/tps-challenge`, `/playground`, `/profile`.
