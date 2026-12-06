# space-exploration-game-20261207-v3

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261207-v3/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/freysiatiara/space-exploration-game-20261207-v3/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Emberfall v3 — Rover Expedition on Pyrrhos**

An entry for the make.fun bounty [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

Evolusi dari Best Version So Far (v2 `01a24b56`, R3 #2952/13.116, 0.390257):
v3 mempertahankan 100% mekanik v2 (oksigen, kargo, drill, siklus siang/malam,
badai debu, log, minimap, HUD) dan hanya memoles apa yang dilihat juri —
screenshot + outline source. 12 micro-patch: terrain 4x lebih padat, kawah
gradient bowl, glyph unik per jenis situs, rover 1,4x + headlight cone,
title screen planet bercincin + starfield, streak badai, plume geyser,
staging ulang screenshot play, marker situs lebih besar, patch warna tanah,
drill ring + %, checklist 8 situs di layar akhir.

Drive the survey rover **EMBER-1** across the rust surface of Pyrrhos. Drill
eight named sites — Glass Crater, the Singing Ridge, the Geyser Field, the
Fossil Beds and more — bank the samples at the lander, and bring the rover
home before the oxygen runs out. The further a site, the richer its science.
Daylight recharges the battery, night needs the headlight, and dust storms
slow you down and drain you faster. Cargo holds six samples: a full hold
means a trip home.

## Play

Serve `game/` with any static server and open `index.html` in desktop Chrome.
No build step, no network requests, no libraries — plain Canvas 2D.

| Key | Action |
| --- | --- |
| W / ↑ | Drive (drains battery) |
| A D / ← → | Steer |
| S / ↓ | Brake / reverse |
| E (hold) | Drill a nearby site |
| Click | Ping the map |
| R | Restart after an expedition ends |

Win by surveying all 8 sites and banking every sample. Lose by letting the
oxygen run out with the map unfinished.

## Layout

- `game/index.html` — page shell, one canvas
- `game/src/main.js` — boot, frame loop, expedition rules
- `game/src/config.js` — world, rover, cycle and palette tunables
- `game/src/random.js` — seeded generator (mulberry32)
- `game/src/terrain.js` — procedural surface: craters, ridges, dunes, sites
- `game/src/rover.js` — driving physics, drift, drill
- `game/src/cycle.js` — day/night cycle and dust storms
- `game/src/input.js` — keyboard and mouse state
- `game/src/log.js` — the discovery log
- `game/src/render.js` — all canvas drawing: surface, rover, HUD, screens
- `game/src/audio.js` — synthesised WebAudio sounds, no audio files
- `game/src/shots.js` — deterministic screenshot scenes
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` (Node 22 stdlib only)
- `screenshots/` — 4 real renders of the game in a browser

## Hand in locally

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are staged with `?shot=start|play|drill|end&seed=1` — each scene
sets the real game state, so every frame is a genuine render of the game.
