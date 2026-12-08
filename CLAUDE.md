# CLAUDE.md — instructions for Claude working in this repo

## What happened to this repo
This repo now holds the **Driftwing GP** codebase (formerly "Apex Rush"): a single-page three.js arcade
racer with 25 courses, ghosts, leaderboards and multiplayer. (The old educational iOS app was removed;
this repo is the web game only.) It **replaces** the earlier Vite/TypeScript
prototype that used to live here. That old version is still in git history if anything needs to be
recovered — do not restore it or mix the two codebases.

## Instructions from the project owner (follow these exactly)
> "use this driftwing gp file, and keep the mechanics (but change the drifting to actual drifing that charges up nitros that you can use by pressing n) but keep improving the graphics and all the look and feel and ui."

In practice:
- **Use this codebase** (the Driftwing GP game in this repo). Do not start over or bring back the old prototype.
- **Keep the existing mechanics** (courses, physics feel, driving tutorial, ghosts, leaderboards, multiplayer) — with one change:
- **Real drifting that charges nitro.** Make drifting an actual controllable slide (the rear steps out, you
  counter-steer, smoke and tyre squeal). Drifting fills a **nitro meter** (longer, faster, cleaner drifts fill it
  faster). Press **N** to fire nitro for a speed boost that drains the meter. Show the meter in the HUD, add a
  boost effect (FOV kick, flame/trail, sound), and give touch and controller players a nitro button too.
- **Then keep improving the graphics, look and feel, and UI** — see the priorities below.

## Your job: refine the graphics, look and feel
Make the game look as close to a modern console racer (Forza Horizon is the reference) as a browser can.
Apart from drift + nitro, don't change how it plays. Priorities, in order:

1. **Lighting** — better sun/shadow quality (shadow camera fitted to the car, sharper contact shadows),
   richer sky and image-based lighting per theme, time-of-day warmth.
2. **Materials** — car paint with clearcoat and environment reflections, wet/dry road with subtle
   roughness variation, tyre and glass materials, less flat shading on hero props.
3. **Post-processing** — improve the existing bloom/composite pass: better bloom threshold, light
   vignette, motion blur or speed lines at high speed, subtle colour grading per theme, FXAA/SMAA.
4. **Atmosphere & effects** — height fog, tyre smoke and drift sparks, dust/rain/snow particles,
   skid marks, heat haze, glide/boost trails.
5. **Car presentation** — nicer showroom/garage lighting, camera shake and FOV kick on boost,
   smoother chase camera.
6. **UI polish** — menus, HUD and results screens: cleaner type, motion, transitions.

## Where things are
- `src/game.html` (~6,800 lines) — everything except courses/scenery/models:
  - three.js **r128** loaded from cdnjs (line ~975). Upgrading three.js is allowed only if nothing breaks.
  - Renderer setup: ACES tone mapping, PCFSoft shadows (~line 1523).
  - Sky shader (~1557), PMREM environment (~1581), bloom + composite post pass (~1600–1670).
  - `THEMES` table: per-theme sky, sun, fog, exposure (~1673). Weather system `WX` just below.
- `src/scenery/_kit.js` — shared, seeded, instanced scenery helpers. `src/scenery/<course>.js` — each
  course's props and landmarks.
- `src/models/*.js` — car models (`apexf1.js` is the one in the build).
- `src/courses/` — track geometry and gates. **Do not edit** (see rules).

## Hard rules
- **The only gameplay change allowed is drift + nitro.** Otherwise leave the CORE block in `src/game.html`
  (physics, fixed 1/120 s step, race logic) and `src/courses/` alone. Keep the physics deterministic
  (no randomness or frame-rate dependence in the drift/nitro code), update the core tests and snapshots that
  the change affects, and start fresh leaderboards/ghosts for the new handling (change the board namespace
  rather than mixing old and new times).
- **Keep it one self-contained page.** `python3 build.py` must still produce `dist/driftwinggp.html`.
- **Performance:** hold 60 fps on a mid-range laptop. Put expensive effects behind a **Graphics: Low /
  Medium / High** setting (default Medium, auto-drop to Low if frame time stays high).
- **Original assets only.** No textures, models, logos, fonts or music from other games or brands.
  Procedural or CC0 assets are fine; list any CC0 sources in the README.
- Keep scenery props off the road and out of glide lines — `dist/driftwinggp.html?test=scenery` checks this.

## How to check your work
```bash
python3 build.py                     # must succeed
./tests/run.sh                       # core tests must still pass
./tests/shot.sh lava-gorge start     # renders a real frame to shots/ — compare before/after
```
Open `dist/driftwinggp.html?test=scenery` and `?test=race&only=lava-gorge` in a browser if you can.

## How to deliver
- Work on a branch, small focused commits, one PR per area. Do **drift + nitro first**, then lighting,
  materials, post-processing, effects, UI.
- In each PR description: what changed, before/after screenshots from `tests/shot.sh` if you can make
  them, and any performance cost.
- Never push straight to `main`.
