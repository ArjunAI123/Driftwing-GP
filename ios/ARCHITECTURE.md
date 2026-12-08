# Formula Labs Education: STEM Racing — architecture

A native iOS/iPadOS educational racing game for ages 9–11 (Kids Category band), playable by
8–14. One Swift codebase builds two products:

| Product | Built from | Ships to |
|---|---|---|
| **Formula Labs Education: STEM Racing** (full app) | `StemRacing.xcodeproj` (generated from `project.yml`) | App Store, iPhone + iPad, iOS 18+ |
| **Formula Labs Education — 3-minute playground** | `Playground/StemRacing.swiftpm` | Swift Student Challenge (Swift Playgrounds 4 / Xcode) |

---

## 1. Where it came from: the web version in one page

The web game (`src/game.html` + `src/courses/*.js`) is a single-page three.js app. The parts that
matter for the port:

**Tracks.** A course is a closed loop of control points `[x, z, height, flags]`, written either as
raw points or with the course kit's turtle-style path builder (`straight(len, climb)`,
`turn(deg, radius, climb)`, `gap`, `panel`, `glide`, `boost`, `done()`). `buildTrack` runs a
centripetal Catmull-Rom spline through the points, resamples it every 1 m (`DS`), and stores per
sample: position, tangent, up, right, signed curvature `kc` (smoothed twice over ±18 m), bank angle
(`kc × bank`, clamped to ±0.45 rad) and a flag byte (1 gap, 2 boost pad, 4 no walls, 8 glider
panel, 16 glide section). The kit's `refine` pass then smooths heights and bank except within 40 m
of jumps and gliders. Gates (checkpoints) are spaced evenly by index, pushed clear of gaps, panels
and pads, and locked by recorded "anchors". Boost rings are placed along glide sections. Courses
can have a hazard floor (lava/water) that sinks the car and respawns it before the run-up.

**Cars.** Nine builds (the brief said eight: Formula, Wedge GT, Cheese Wheeler, Mouse Racer, Rubber
Duck, Hot Dog, Vortex GT, Toaster, Fried Chicken). Physics is shared; each car rates Speed,
Acceleration, Handling and Drift 1–10 from a pool of exactly 24 points, and each stat point is
tuned (`STAT_K`) to be worth the same lap time. Cars unlock with medals.

**Physics model** (`CORE.step`, deterministic, fixed `DT = 1/120 s`, no physics engine):

- *On the road*: the car's forward vector is projected onto the surface. Steering yaws it at a rate
  limited by `yawMax(v) = 2.7/(1 + v/26) + 0.45` rad/s. Engine:
  `a = acc·(1 − (v/vmax)²) + 6·(1 − v/vmax)` with `vmax = 86 m/s`. Brakes: constant 58 m/s². Coast:
  2.4 m/s². Sideways velocity decays as `exp(−grip·dt)` (grip 9, drift 4.2), clamped to a maximum
  slide. Gravity acts along the slope with **G = 24 m/s²**.
- *In the air*: ballistic (`vy −= G·dt`), with gentle air yaw.
- *Gliding* (after a glider panel, over a glide section): pitch is controlled by gas/brake, speed
  changes by `−0.85·G·sin(pitch) − 0.0006·v²`, and it stalls below 24 m/s. Rings multiply speed ×1.5
  (capped at 125 m/s).
- *Walls*: the car slides along them; hard hits (>14 m/s into the wall) rebound 12%.
- *Drift boost* (course kit): holding drift through a corner charges three tiers (0.7 / 1.6 / 2.8 s)
  that release as 0.5 / 0.9 / 1.5 s of boost. (Ported for parity and golden tests, but the iOS game
  never drifts: see "Tilt-only driving" below.)
- *Race logic*: gates are crossed by centreline index, splits are recorded at each one, and the lap
  counts when the index wraps.

**Game loop.** `requestAnimationFrame` → accumulator → N × `CORE.step` at 120 Hz → events (`cp`,
`lap`, `boost`, `glide`, `ring`, `land`, `wall`, `respawn`, `lava`, …) drive sound, HUD and effects.
The renderer interpolates between steps. Ghosts record a 9-float pose at 20 Hz and replay it
interpolated, and split times are recovered by replaying the path past the gates. Medal times come
from the bot's reference lap (`author = 0.975·bot − 4`, `gold = 1.03·bot − 3`, …).

Around this sit the online parts: Firebase leaderboards, Elo multiplayer rooms, friend challenge
codes, AdSense, analytics and the CrazyGames/Poki SDKs. None of them come to iOS (see DECISIONS.md §5).

---

## 2. Repository layout

```
driftwinggp/
  src/ … build.py …            the web game (unchanged; it is the reference implementation)
  tools/export-golden.js       dumps reference numbers from the web CORE for the Swift tests
  tools/content/  Python that writes and checks the later worlds of each course (see its README)
  ios/
    ARCHITECTURE.md  DECISIONS.md  APPSTORE.md  WWDC.md
    project.yml                XcodeGen spec → StemRacing.xcodeproj (app, unit tests, UI tests)
    StemRacing.xcodeproj       generated from project.yml
    Packages/ApexKit/          Swift package: everything that is not app-target glue
      Sources/ApexCore/        physics, tracks, course kit, courses, bot, medals, ghosts, telemetry
      Sources/ApexLearn/       curriculum model + loader, progression engine, activity goals
        Resources/curriculum.json   the content (editable without code changes): subjects (the
                                    courses a player picks) → worlds → units → lessons and races
      Sources/ApexUI/          SwiftUI screens + RealityKit race view + tilt/touch input
      Tests/ApexCoreTests/     physics tests, incl. golden comparisons with the web CORE
      Tests/ApexLearnTests/    curriculum integrity, progression, activities driven by the bot
    App/                       full-app-only code: @main, StoreKit unlock, parental gate wiring,
                               Info.plist, PrivacyInfo.xcprivacy, Assets.xcassets
    AppUITests/                XCUITest: onboarding → first lesson → first race
    Playground/StemRacing.swiftpm   Swift Student Challenge app playground
    tools/sync-playground.sh   copies ApexCore/ApexLearn/ApexUI sources into the .swiftpm
    tools/test.sh              runs the package tests with the Command Line Tools (retries a flaky plugin load)
    tools/RenderShot/          renders race frames offscreen on a Mac (scene checks, screenshots)
    tools/make-icon.swift      draws the app icon
```

### Module graph

```
ApexCore  (Foundation only — no UIKit, no RealityKit; runs in `swift test` on a Mac)
   ▲
ApexLearn (Foundation only; depends on ApexCore so activities run on the real simulation)
   ▲
ApexUI    (SwiftUI, RealityKit, Charts; CoreMotion behind #if os(iOS))
   ▲                         ▲
App target (StoreKit,        Playground (flattened copy of the three modules + a demo
 parental gate, privacy)      entry point; no StoreKit, everything unlocked)
```

**Rules that keep the playground and the app on one codebase:**

1. ApexCore, ApexLearn and ApexUI never import StoreKit or GameKit and never touch the network.
   Anything store-related goes through a `Entitlements` protocol that ApexUI asks; the app supplies
   a StoreKit implementation and the playground supplies `AllUnlocked`.
2. Cross-module imports are written `#if canImport(ApexCore) import ApexCore #endif`, so the same
   files compile when `sync-playground.sh` flattens them into the playground's single module.
3. Resources (curriculum JSON) are loaded through `CurriculumStore.load(bundle:)`. The package uses
   `Bundle.module`, the playground uses `Bundle.main`, and the choice is one `#if SWIFT_PACKAGE`.

---

## 3. Simulation (ApexCore)

A direct port of `CORE` + the course kit (`_kit.js`). Behaviour matches the web game:

- `Track` keeps the same per-sample arrays as the JS version. Positions and frames are stored as
  `[Float]`, exactly like the web's `Float32Array`, and all arithmetic runs in `Double`, so the two
  implementations round identically. `JSMath.hypot` reproduces V8's `Math.hypot` (Kahan-compensated)
  and `JSMath.round` reproduces `Math.round`.
- `Car` is a `struct` stepped by `Sim.step(track:car:input:params:)`. `PhysicsParams` holds the
  constants (`G`, `vmax`, `brake`, `grip`, …). Lessons can override a few of them (DECISIONS.md §4),
  and races always use the defaults.
- `Courses` contains all 19 layouts: the two practice maps, the three lesson courses (Red Rock
  Canyon, Jade Ruins, Meridian Boulevard; free) and the other 14 live web courses (with the unlock).
  They are written with the same path builder calls (Gus Loop from its parametric curves), so the
  geometry, gates and anchors come out as on the web. Lava Gorge and Cascade Caverns have hazard
  floors: the car sinks for half a second, then `CourseKit.safeIndex` puts it back far enough
  before the gap to reach jump speed again.
- `RaceRun` is one headless run: steps the car, records telemetry, jumps (`FlightTracker`) and a
  ghost, and knows when the race is over. The race screen and every lesson activity drive one.
- `TiltSteering` is the pure tilt logic (here rather than in ApexUI so it is unit-tested on a Mac).
- `Bot` drives reference laps (medal times), the menu demo and the automated activity tests.
- `GhostRecorder` / `Ghost` record poses at 20 Hz and replay them interpolated. They're stored as
  JSON in Application Support, one best per track.
- `Telemetry` samples t, distance, speed, height, forward/lateral acceleration and airborne state at
  20 Hz. It is the raw material for graphs and lesson questions.

**Golden tests.** `tools/export-golden.js` loads the web CORE in Node and writes
`Tests/ApexCoreTests/Fixtures/golden.json`: track sample counts, lengths, gate indices, sampled
geometry, bot lap times and splits, and a scripted 30 s input trace. The Swift tests compare
against it, so any divergence from the web physics fails CI.

## 4. Learning (ApexLearn)

```
Curriculum ─ worlds[] ─ units[] ─ nodes[]  (lesson | race | review)
Lesson     = concept card(s) → in-race activity → check (3–5 questions)
```

- **Concept card**: a title, two or three short paragraphs, a key formula with a worked example,
  and a "Planet Apex fact" that ties the idea to the car.
- **Activity**: one of a small set of `ActivityKind`s (`measureRun`, `holdSpeed`, `launchAndGraph`,
  `stopInBox`, `airtime`, `clearTheGap`, `steadyCircle`, `gripSlide`, `glide`, `rings`,
  `lapFractions`; see `ActivitySpec.Kind`). Each has parameters in the JSON (track, start and end gate,
  targets, tolerances, physics overrides) and `ActivityRun` watches the live
  simulation and telemetry and decides pass/fail. Because the goal runs on `Sim.step`, the unit
  tests can drive every activity with the bot and prove it is completable, and that the number the
  lesson teaches (stopping distance, minimum jump speed, …) is what the car actually does.
- **Check**: `choice`, `numeric` (answer, tolerance, unit) or `trueFalse`. Every question has a
  short explanation shown after answering.
- **Progression** (`ProgressEngine` over a `PlayerProgress` value; pure and testable): XP, a daily streak (any lesson, race or
  review), five hearts (lose one per wrong answer; refill one every 30 min or all at once by doing
  a review — never by paying), concept mastery 0–5, and spaced review on Leitner intervals
  (1, 3, 7, 16, 35 days). Nodes unlock in path order: lessons unlock the unit's race, and finishing
  that race unlocks the next unit.
- **Parent dashboard** reads the same `Progress` value: mastery and accuracy per concept, minutes
  played per day, and what is due for review.

`PlayerProgress` is a single `Codable` value saved to Application Support (`progress.json`).
Nothing leaves the device.

**Tests (64, Swift Testing, `tools/test.sh`; parameterised ones run once per course or car):**
golden comparisons with the web core for all 19 courses and 9 cars, including hazard floors; physics claims
the lessons make (stopping distance, area under the graph, v²/r, distance = speed × airtime, free
fall, ring boost, car specialties, helix angle, medals, ghosts); tilt steering; curriculum integrity
(ids, shapes, answer keys, no placeholder text, facts checked against the real tracks); every
activity completed by a scripted player on the real physics, with wrong strategies failing; and the
progression rules.

## 5. Presentation (ApexUI)

- **SwiftUI** for every screen: onboarding, the learning path, concept cards, quizzes, the activity
  briefing and results (Swift Charts v–t graphs), garage, settings, parent dashboard and paywall.
- **RealityKit** (`RealityView`, virtual camera, non-AR) for the race:
  - `RaceScene` sweeps the road, walls, edge stripes, boost pads and gates from the `Track`
    arrays into `MeshDescriptor`s, chunked every 256 m so off-screen pieces are culled.
  - `CarModel` builds the four ported cars from primitives (the same shapes as the web
    procedural bodies), in the player's colour. Ghosts use a translucent material.
  - `RaceController` owns the fixed-step loop. A `SceneEvents.Update` subscription accumulates frame
    time and runs `Sim.step` at 120 Hz (at most 12 steps a frame), interpolates the car pose, and
    publishes HUD state (speed, lap, gate, split) to SwiftUI.
  - The chase camera is ported from `updateCamera` (lerped follow plus speed-based FOV).
  - `SceneDressing` adds the world around the road, after the web scenery kit
    (`src/scenery/_kit.js`), all generated and seeded by the course id so a course looks the same
    every race: props scattered beside the track by theme (pines, round trees, palms, rocks, mesas,
    cacti, towers with lit bands, glowing crystals, domes, tents, coral, asteroids, giant flowers),
    a far ring of mountains, mesas, skylines, volcanoes or neon spires hazed towards the horizon
    colour, clouds by day and stars by night, a sun or moon glow, a grandstand with a crowd at the
    start, and roadside boards showing the lessons' formulas ("SPEED = DISTANCE ÷ TIME",
    "CORNERS: a = v² ÷ r"). Props are merged into one mesh per colour, so a course is a few dozen
    draw calls. `RoadClearance` (a grid of track samples) keeps everything off the road.
  - `SceneTextures` makes every texture in code: asphalt and ground grain (tiling value noise),
    boost-pad and glider-panel chevrons, the sky gradient, the sun glow and the sign boards
    (CoreText). No image files ship.
  - `CarEffects` animates the player's car: a particle flame while boosting, brake lights when the
    autopilot slows for a corner, front wheels that turn with the steering, and a grounding shadow.
  - The HUD has a race progress bar, a speed bar, start lights and speed lines while boosting.
- **Screens** use the same procedural models: `CarShowcase` (welcome, car picker, garage) turns the
  chosen car on a podium; `TrackMap` draws the course from above on the race briefing.
- **Input**: `TiltSteering` (pure logic in ApexCore, tested) maps device attitude to a steer value
  in [−1, 1] with neutral calibration at race start, a dead zone, sensitivity and response curve.
  It handles both landscape orientations on iPhone and iPad. `MotionSource` wraps
  `CMMotionManager` at 60 Hz. The steering angle is how far the screen's right edge dips below
  horizontal (`asin` of gravity along the screen's right axis), so it works upright, leaned back or
  nearly flat, and pitching the device never steers. Neutral is taken at "Go!" and again on resume.
  Without a motion sensor (Simulator, Mac) the player holds the left or right half of the screen.
- **Audio**: `RaceSound`, an AVAudioEngine synth (engine tone that follows speed, event blips), in
  the ambient category. There are no driving buttons; a **Steering help** setting (the bot's
  look-ahead blended into the player's steering, up to fully automatic) makes every race
  finishable with limited motor control.

### Tilt-only driving

The player only steers. `Autopilot` (ApexCore) works the pedals in races: full gas up to
**83.3 m/s** (300 km/h, the owner's maximum), easing off before bends to the speed the car can turn at (the reference
bot's corner rule: tightest curvature in the look-ahead against `yawMax(v) · handling`), braking
back to 300 km/h on descents, and flying the glider's pitch. Boost pads and rings still push past
300 km/h for a moment. Races and lessons both use the web game's `.standard` physics
(`Autopilot.raceParams` is `.standard`): its engine tops out at 86 m/s (310 km/h), and even the
slowest car (Rubber Duck, 85.9 m/s) can reach 300 km/h.
Medal times come from `Autopilot.lap` (bot steering, autopilot pedals): author is within 0.5 s of
it, then +4 / +10 / +22 %. Lesson activities set the pedals themselves (full gas, a cruise speed,
brakes at a distance the player chose, or the autopilot). The handbrake input is never used, so
nothing drifts; tests check that mashing every pedal changes nothing.

## 6. Two targets

| | App | Playground |
|---|---|---|
| Content | Full curriculum (2 worlds now) | `demo: true` nodes only (one lesson per world) |
| Purchases | StoreKit 2 non-consumable `unlock.allworlds`, behind parental gate | none (`AllUnlocked`) |
| Persistence | Application Support | in memory (judges always start fresh) |
| Onboarding | full | 20-second version |
| Game Center | compile flag, off for v1 | none |
| Size | — | < 25 MB zipped (no textures; procedural meshes only) |

`tools/sync-playground.sh` is the only bridge. Run it before zipping the playground, and CI fails
if the copied sources are stale (`--check`).
