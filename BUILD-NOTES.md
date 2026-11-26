# BUILD-NOTES — Meridian Ridge Run (best-flight-game-20261126-0057)

## Entry

- **Game:** Meridian Ridge Run — fly the Kestrel K-7 from the coast up the
  valley to Meridian Ridge: thread 8 glowing rings, then land on runway 09.
- **Repo:** https://github.com/feriyansyahlubis/flight-game-20261126
- **Commit:** (see git log; first commit on main)

## What was built

- `game/` — a complete 2.5D flight game, pure canvas 2D, zero libraries,
  zero network requests, all code written from scratch for this entry:
  - `src/main.js` — bootstrap + fixed-step loop
  - `src/game.js` — state machine (title / flying / paused / crashed /
    landed), mission, score, ring passing, landing & crash rules
  - `src/aircraft.js` — flight physics: throttle, pitch, banked turns,
    lift & stall, fuel burn
  - `src/render.js` — chase-view renderer: sky, sun, ridge silhouettes,
    projected terrain heightfield, runway, town, clouds, rings, aircraft
  - `src/terrain.js` — procedural heightfield (hills, mountain ridge,
    western sea coast, flattened runway area)
  - `src/course.js` — 8 rings, runway, two towns, clouds
  - `src/hud.js` — altitude/speed/heading panels, compass tape, fuel &
    throttle bars, attitude indicator, mission panel, title/pause/end screens
  - `src/path.js` — winding valley centreline; `src/rng.js` — seeded noise
  - `src/audio.js` — synthesised WebAudio (engine hum, wind, chimes, alarms)
  - `src/input.js` — keyboard (W/S pitch, A/D bank, Shift/Ctrl throttle,
    P pause, M mute, R restart, Enter start; click to start)
  - `src/shots.js` — deterministic screenshot states
    (`?shot=start|play|ring|land&seed=7`)
- `main.ts` — hand-in program, typed from scratch (Node 22, stdlib only):
  copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
  via `buildDossier` from the vendored library.
- `vendor/makefun-game.ts` — kit copy, byte-identical (sha256 dc671875…).
- `LICENSE` — MIT, copied from the kit starter.
- `README.md` — with the three make.fun badges (full owner/repo format).

## Verification done by the builder

- All 13 game modules import cleanly under Node 24 (ESM).
- Headless logic simulation (Node, scripted autopilot): all 8 rings passed
  (scores 350/250 per ring), and a stabilised final approach ended in
  `landed` with landing quality 64% and score 1794. Crash paths
  (terrain / stall / hard landing) and fuel burn were exercised.
- Two bugs found and fixed during testing:
  1. Turn direction was inverted (bank sign) — the aircraft circled into
     the ridge. Fixed in `aircraft.js` + sprite bank in `render.js`.
  2. Touchdown window overlapped the terrain-crash threshold (2 m window,
     crash checked first) — a gentle touchdown could count as a crash.
     Landing is now checked before the crash is applied, and the flare
     window is runway alt + 10 m.
  3. Ring radius raised 58 → 72 m after a 66 m near-miss; lift now scales
     below stall speed so a slow aeroplane sinks instead of climbing.
- Screenshots: real renders in headless Chromium
  (`chromium_headless_shell-1255 --screenshot`, 1280×800,
  `--virtual-time-budget=6000`), served over local HTTP. Each screenshot
  was viewed and checked: HUD (ALT/SPD/HDG) visible, aircraft in frame,
  rings/runway ahead, no console errors (`--enable-logging=stderr`
  showed no console messages).
  - `1-start.jpg` — title screen over the valley (cover)
  - `2-play.jpg` — mid-flight, ring 3 ahead, sea + snowy ridge
  - `3-ring.jpg` — closing on ring 5, ring fills the frame
  - `4-landing.jpg` — final approach, runway 09 + town ahead
  All 1280×800 JPEG q80, 61–66 KiB each (limit 256 KiB).
- `main.ts` run twice with `MAKEFUN_OUTPUT_DIR=out|out2`: outputs
  byte-identical (`diff -r` clean). `out/` holds `game/`, `screenshots/`,
  `dossier.json` (399,225 bytes). No `http(s):` references anywhere in `game/`.
- Visual fixes after first screenshot review: removed the artificial
  horizon band, softened terrain colour variation, extended the terrain
  grid to 34 rows so the far row sits on the horizon, moved the title
  camera over the green valley.

## Known limitations

- The scripted test autopilot cannot fly a full circuit back to the
  runway after overshooting (pure pursuit orbits a point at turn radius);
  the mission was validated piecewise instead (rings end-to-end +
  landing from a stabilised final). A human pilot lines up visually.
- Sound needs a user gesture (browser autoplay policy); silent in
  headless screenshots, as expected.
