# Driftwing GP

Online time-trial stunt racing in one HTML page. 20 courses, 8 car builds, medals and ghosts,
a daily challenge, friend challenge codes, leaderboards and Elo-ranked multiplayer rooms.

**Play:** open `dist/driftwinggp.html` in Chrome, Edge or Safari. (Online leaderboards and rooms work when the
page is published as a Claude artifact; a downloaded copy keeps times on the device and uses direct
peer-to-peer rooms.)

## Build and test

```bash
python3 build.py          # assembles dist/driftwinggp.html from src/
./tests/run.sh            # core tests (physics, courses, hazards, league rules) in headless Chrome
./tests/plot.sh lava-gorge          # plan + height profile of one course -> shots/plot-<id>.png
./tests/shot.sh lava-gorge start    # real WebGL frame (start | mid | land | top) -> shots/
```

Scenery checks: open `dist/driftwinggp.html?test=scenery` (every course loads, brands itself with Driftwing GP
signs and keeps every prop off the road and out of the glide lines). Autopilot races:
`?test=race&only=lava-gorge,obsidian-keep`.

## Layout

- `src/game.html` — the game: CORE physics (deterministic, fixed 1/120 s step, no THREE), renderer, cars, UI.
- `src/courses/_kit.js` — course kit: map-space authoring, gate placement with recorded anchors, bank
  smoothing, rolling contact, hazard floors (sink and respawn), bot landing. Every wrap checks the track id,
  so the seven original courses run the untouched code path (the tests assert byte-identical geometry,
  gates and bot laps against the original file).
- `src/courses/_league.js` — daily rotation (join dates keep past days fixed), pairwise zero-sum Elo, standings.
- `src/courses/<id>.js` — one file per added course; `src/scenery/<id>.js` — its theme and landmarks.
- `src/scenery/_kit.js` — seeded, instanced scenery helpers with the 4 m barrier clearance rule built in.

## Originality

All course names, layouts, scenery, signage and cars are original Driftwing GP designs. Course themes draw on
generic settings (a downtown, a mountain railway, a spaceport, a jungle temple, a cinema, a stadium and so
on); no layouts were traced from any other game, and no third-party names, characters, logos, music or art are used.

## Native iOS: Driftwing GP: STEM Racing

`ios/` holds the native Swift port, an educational racing game for the App Store and the Swift
Student Challenge. Start with `ios/ARCHITECTURE.md` and `ios/DECISIONS.md`; the submission
checklists are `ios/APPSTORE.md` and `ios/WWDC.md`. Package tests run without Xcode:
`ios/tools/test.sh`.
