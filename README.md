# Meridian Ridge Run

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/feriyansyahlubis/flight-game-20261126/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/feriyansyahlubis/flight-game-20261126/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

**Meridian Ridge Run** is an original 2.5D flight game that plays offline in a
desktop browser from static files — no network request, no library, no build
step. Fly the Kestrel K-7 from the coast up the valley to Meridian Ridge.

## The mission

Thread all **8 glowing rings** along the winding valley, then put the Kestrel
down on **runway 09**. Every ring scores points and tops up your fuel; a
smooth, well-judged landing earns a quality bonus on top.

Watch your fuel, mind the ridge, and never let the speed fall below stall —
the valley does not forgive a slow aeroplane.

## Controls

| Key | Action |
| --- | --- |
| `W` / `↑` | Climb (pitch up) |
| `S` / `↓` | Descend (pitch down) |
| `A` `D` / `←` `→` | Bank and turn |
| `Shift` | Throttle up |
| `Ctrl` | Throttle down |
| `P` | Pause |
| `M` | Mute sound |
| `R` | Restart the sortie |
| `Enter` / click | Start |

## Play

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
python3 -m http.server 8080 --directory game
```

then open <http://localhost:8080>. The HUD shows altitude (feet), speed
(knots), heading (compass tape), fuel, throttle, attitude, score, rings, and
the distance to the next ring. Sound is synthesised live with WebAudio —
engine hum, wind, ring chimes, and alarms — no audio files.

## Layout

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/` — the game's own source, one job per file:
  - `main.js` — bootstrap and fixed-step loop
  - `game.js` — state machine, mission, score, landing and crash rules
  - `aircraft.js` — flight physics: throttle, pitch, banked turns, lift, stall
  - `render.js` — chase-view renderer: sky, ridges, terrain, runway, town, rings, aircraft
  - `terrain.js` — procedural heightfield: hills, ridge, sea coast, runway flattening
  - `course.js` — rings, runway, towns, clouds
  - `hud.js` — instruments, compass, attitude indicator, screens
  - `path.js` — the winding valley centreline
  - `rng.js` — seeded noise
  - `audio.js` — synthesised WebAudio sound
  - `input.js` — keyboard input
  - `shots.js` — deterministic screenshot states (`?shot=start|play|ring|land`)
- `screenshots/` — real renders of the game, taken in headless Chromium.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.

## Hand-in check

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/` then holds `game/`, `screenshots/`, and `dossier.json`; running it
twice writes the same bytes.

## License

MIT — see [LICENSE](LICENSE).
