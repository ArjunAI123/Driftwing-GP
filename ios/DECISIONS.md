# Decisions

Each entry says what was decided, why, and what it costs. "Approved" marks the decisions the
product owner signed off on (engine, pricing, dropped features).

## 1. 3D engine: RealityKit — approved

| | SceneKit | RealityKit | Metal |
|---|---|---|---|
| Dev speed | fastest: mature scene graph, `SCNGeometry` from arrays | fast: `MeshDescriptor`, entities, PBR materials | slowest: own renderer, shaders, culling, lighting |
| iPhone/iPad performance | good | good; same Metal backend Apple optimises today | best possible, if we do the work |
| Playground (Swift Playgrounds on iPad) | works | works (`RealityView`, iOS 18) | works, but shaders in a playground are painful |
| Future | **deprecated at WWDC25** (maintenance only) | Apple's current 3D framework, shared with visionOS | permanent |
| Swift Student Challenge optics | dated | current | impressive but no visible benefit |

**RealityKit.** The race needs swept meshes, a few hundred entities, a chase camera and basic
lighting, which RealityKit does well, and it keeps us on the framework Apple is investing in.
Metal would cost weeks for no visible gain at this art style. SceneKit would be quicker to start,
but building a new app on a deprecated framework is a risk for both the App Store and the judges.

Physics does **not** use RealityKit physics. It is the ported deterministic simulation (ApexCore),
so ghosts, medals and lesson numbers stay exact and testable without a GPU.

**Cost:** `RealityView` in a non-AR SwiftUI view needs **iOS 18**, so the minimum target moves from
the brief's iOS 17 to iOS 18. Every iPhone that runs iOS 17 runs iOS 18 (XS/XR and later). On iPad,
iPadOS 18 drops the 2018 iPad (6th generation) and the 2017 iPad Pros (A10X), which are old enough
that they would struggle with the 3D race anyway.

## 2. Pricing: free download + one non-consumable unlock — approved

- World 1 (Speed Street) is free in full, including its races, so a parent can judge the app
  before paying.
- One non-consumable IAP, `unlock.allworlds` ("Unlock all worlds", suggested US$7.99), unlocks every
  current and future world. There are no consumables and no subscription.
- The purchase button sits behind the parental gate (§6). Restore Purchases sits on the same
  screen, also gated.
- Hearts never connect to money. They refill over time or by doing a review lesson.
- The playground has no StoreKit at all.

## 3. Playground strategy: one codebase, flattened copy

The Swift Student Challenge needs a self-contained `.swiftpm` ZIP (≤ 25 MB) that runs offline. A
playground can't depend on a package outside its own folder, because the ZIP wouldn't contain it.
So:

- All shared code lives in `Packages/ApexKit` (three modules).
- `tools/sync-playground.sh` copies those sources into `Playground/StemRacing.swiftpm/Sources/`
  and adds the curriculum JSON as a resource. Cross-module imports are written
  `#if canImport(ApexCore) import ApexCore #endif`, so they compile as one module.
- The playground has its own tiny entry point (`PlaygroundApp.swift`) that runs the 3-minute demo
  script (WWDC.md) and uses `AllUnlocked` entitlements with in-memory progress.
- `sync-playground.sh --check` fails if the copy is stale, so the submission always matches the app.

Rejected: symlinks (Swift Playgrounds and ZIP uploads don't preserve them reliably) and a git
submodule (same ZIP problem).

## 4. Physics realism, concept by concept

The rule from the brief is that the activity runs the same physics as the car. Where the arcade
values are unusual, the lesson labels them honestly instead of hiding them.

| Concept | Game physics | Decision |
|---|---|---|
| Speed, velocity, acceleration | Real kinematics of the simulated car | **Real.** Graphs and numbers come straight from telemetry. |
| Unit conversion | — | **Real.** Speeds are shown in m/s; the conversion lesson uses km/h; ×3.6 is exact. |
| Gravity / falling | Ballistic with **G = 24 m/s²** | **Labelled: "Planet Apex".** Kept at 24 because every jump and glide is tuned to it. Lessons teach that g depends on the planet (Earth 9.8, Moon 1.6, Planet Apex 24) and every formula works for any g. Check questions use both. |
| Projectile motion | Ballistic, no air drag off-glider | **Real** (for g = 24). The "clear the gap" prediction `v ≥ d / √(2h/g)` is checked against the simulation in a unit test. |
| Braking / stopping distance | Constant deceleration, 58 m/s² (≈ 6 g, race-car-with-parachute) | **Lesson override.** Activities can set `brake` (e.g. 12 m/s², a road car) via `PhysicsParams`; `d = v²/2a` then holds exactly on the flat Drag Strip, which a test verifies. Races keep 58. |
| Circular motion | Turning rate limited by `yawMax(v)`; path is real | **Real for kinematics** (a = v²/r measured from telemetry). The *grip limit* is arcade and labelled as such. |
| Friction & drifting | Lateral velocity decays exponentially; drift lowers grip 9 → 4.2 | **Labelled "arcade grip".** Taught qualitatively (less grip = more slide) with the measured slide angle. No μ numbers are claimed. |
| Energy (glider) | Along-path gravity 0.85·G plus drag 0.0006·v² | **Real with labels.** "Wings carry some weight" (the 0.85) and "air resistance turns some energy into heat" (drag). The lesson shows measured energy vs. the no-drag prediction. |
| Boost rings | Speed × 1.5 | **Real arithmetic.** Used for percentages: +50 % speed means 2.25× kinetic energy. |
| Collisions / momentum | Walls slide the car; small rebound | **Not taught yet** (arcade). Candidate for World 3 with a dedicated, realistic bumper activity. |

## 5. Ported, rewritten, dropped

**Ported (same behaviour, Swift):** CORE track builder, surface query, car step, bot, car stats;
course kit (path builder, refine, gates and anchors, hazards and safe respawn, drift boost, rolling
contact, sprint courses); medals from the bot lap; ghost recording and playback; every current
course (19 with the two practice maps) and all 9 cars.

**Rewritten (new code, same role):** renderer (three.js → RealityKit, with simplified scenery:
ground, sky, pillars, gates, rings, pads, a few landmarks per theme); HUD and menus (DOM →
SwiftUI); audio (WebAudio synth → AVAudioEngine tone generator); input (keyboard/gamepad → tilt +
touch + MFi controller); the first-run tutorial (now the onboarding lesson); persistence
(localStorage → Application Support JSON).

**Lesson courses (free):** Drag Strip and Skid Circle (practice maps that become lesson labs), Red
Rock Canyon (jumps → projectile motion), Jade Ruins (glider → energy), Meridian Boulevard (540°
garage helix → angles and fractions).

**The rest of the live set (with the unlock):** Backyard Grand Prix, Gus Loop, Arcade Overload,
Ocean Floor Drive, Overclock, Midnight Matinee, Quarry Hollow, Cascade Caverns (water floor), Lava
Gorge (lava floor), Starfall Ridge, Sky Bazaar, Orbit Station, Neon Helix and Prism Ribbon. They are
free races in the garage, not lessons yet; World 3 can teach on them. Golden tests cover all 19.
The extra courses join the same single unlock as World 2; they are not a separate purchase.

**Cars:** Formula, Wedge GT, Mouse Racer, Cheese Wheeler, Rubber Duck, Hot Dog, Vortex GT (the web
"lambo"; its licensed 3D model stays on the web, this one is procedural), Toaster and Fried Chicken.
Their web ratings are kept, but with tilt-only driving (§8) only Acceleration and Handling
("Corners" in the garage) still matter: every car cruises at 83 m/s (300 km/h) and nobody drifts. The garage
shows those two bars. Rubber Duck and Hot Dog lose most of their edge (their points were in Drift);
they stay as fun picks.

**Car unlocks use medal points** (best medal per course: bronze 1, silver 2, gold 3, author 4).
The first version counted courses with a medal, which could never reach the 4- and 6-medal cars
because only three courses award medals for free. Every car can now be earned on the three free
courses (12 points), so no car is behind the purchase.

**Scenery is simplified** (deferred, not dropped): each course has its theme's sky, ground and
colours, but not the web game's set pieces (volcanoes, the giant PC, the face of Gus Loop). Those
are art, not physics, and can follow as content updates.

**Dropped — approved:**

| Feature | Why |
|---|---|
| Firebase leaderboards, Elo multiplayer rooms, online friend codes, cloud save, public nicknames | Kids Category / COPPA: no accounts, no data leaving the device, no talking to strangers. |
| AdSense, `track()` analytics, CrazyGames/Poki SDK code | Kids Category forbids third-party ads and analytics. |
| 11 retired course layouts | They existed only so old daily-challenge dates kept their meaning. |
| Replay video viewer, weather effects | Deferred until after the curriculum ships; ghosts still race you. |

The offline daily course (deterministic rotation from `_league.js`) stays as the "daily race" that
feeds the streak.

## 6. Kids Category and privacy compliance

- **Age band:** the Kids Category makes you choose one band (5 and under, 6–8, 9–11), and the
  brief's "8–14" spans several. **Choose 9–11.** Age rating **9+** (the content is 4+-clean, but 9+
  matches the band and Apple's current rating tiers). Older kids can still use it.
- **Parental gate** in front of the purchase/restore screen, the parent dashboard's settings, and
  the single external link (privacy policy). It's a hold-to-start, then a spelled-out
  multiplication with a 3-digit answer ("Type the answer to forty-seven times eight"), regenerated
  each time. Most 8–10-year-olds can't do this quickly, and it collects no data.
- **No third-party SDKs, no network calls, no tracking.** `PrivacyInfo.xcprivacy` declares no
  tracking, no collected data and no required-reason APIs: progress and ghosts are plain JSON files
  in Application Support, and nothing reads UserDefaults, file timestamps, boot time or disk space.
- **Game Center:** allowed, but its UI links to profiles and friends, which reviewers often flag
  in Kids apps. It sits behind a compile flag and is **off for v1**. Medals and ghosts work fully
  offline without it.

## 7. Things in the brief that needed changing

1. **iOS 17 → iOS 18** (§1). No iPhone is lost; three 2017–18 iPads are.
2. **"Ages 8–14"** → Kids Category band 9–11 (§6).
3. **Hearts** can't gate play behind money in a no-consumables app; they refill free (§2).
4. **Game Center** is optional and off at launch (§6).
5. **Swift Student Challenge eligibility and rules** (age 13+, enrolled student, individual work,
   ZIP ≤ 25 MB, judged in about 3 minutes, offline) must be re-checked when Apple publishes the
   2027 terms, usually in February. The playground avoids third-party assets entirely:
   the CC BY 4.0 car model from the web version is not used. Cars are procedural.
6. **Brief said `core.js` / `game.js` / `shell.html` and 8 cars.** The repo actually has
   `src/game.html` plus per-course files, and 9 cars. Nothing depends on the difference.

## 8. Tooling

- **XcodeGen** (`project.yml`) generates the `.xcodeproj`, so the project is reviewable text and
  never merge-conflicts. Run `xcodegen` in `ios/`. The generated project is committed too, so
  opening it needs no extra tool.
- **Swift Testing** (`@Test`) for the package tests (runs in `swift test` and Xcode). **XCUITest**
  for the UI flow.
- Shared code is checked on a Mac with `swift build` / `tools/test.sh`. Anything iOS-only
  (CoreMotion, UIKit haptics, the audio session) sits behind `#if os(iOS)` so the rest still compiles
  and is tested off-device. `tools/RenderShot` renders the RealityKit scene offscreen on a Mac, so the
  3D layer has been checked visually without a device.
- **`@StateObject` + a tiny `Local<Value>` box instead of `@State` inside ApexUI.** In the current
  SDKs `@State` is a macro whose plugin ships with Xcode, not with the Command Line Tools, so views
  using it couldn't be compiled on the development Mac. Every ApexUI view still compiles and was
  type-checked; the app's and playground's entry points do use `@State` and need Xcode. Switching
  back to `@State` later is a mechanical change.
- **`PlayerProgress`, not `Progress`:** avoids a clash with `Foundation.Progress`.

## 8. Tilt-only driving (owner's decision, November 2026)

The owner asked that the only thing a player does to race is tilt the device: no gas, brake or
drift buttons, the car accelerating to its top cruise speed by itself and slowing for turns.

- **Races:** `Autopilot` works gas and brake (ARCHITECTURE.md, "Tilt-only driving"). It holds
  **300 km/h** (owner's choice; an earlier version used 200 mph, which needed a raised engine limit).
  300 km/h is under the web car's 86 m/s (310 km/h) top speed, so races run the web game's own
  physics, the same physics the golden tests compare.
- **Medals** measure steering only (the player has no pedals): reference race with the bot's
  steering and the autopilot; author within 0.5 s, gold/silver/bronze +4/10/22 %.
- **Drifting removed.** The drift code stays in ApexCore for parity with the web core, but no input
  ever reaches it. The drift lesson became **Grip in corners**: the car laps the Skid Circle at
  40 then 80 m/s and the game measures the sideways slide (about 4.4× more, close to speed² = 4×;
  labelled arcade grip). This is the same physics the autopilot uses when it slows for turns.
- **Lessons without pedals:** sprints and the launch run at full gas by themselves; the glider's
  nose is flown automatically; **Stop in the box** now asks the child to choose where the brakes
  come on (predict 37.5 m, then test it), the same predict-then-test pattern as the canyon jump.
- **Touch fallback** (no motion sensor, or chosen for accessibility) is holding the left or right
  half of the screen: still no buttons drawn. **Steering help** remains for accessibility.
- **Calibration** is automatic at "Go!" and on resume, so there is no re-centre button.
- **Units: m/s everywhere** (owner's decision): race HUD, results, garage, onboarding and lessons,
  so the numbers in races are the ones the formulas use (distance = speed × time, v²/2a, ½mv², v²/r
  only work in metres and seconds). No unit setting, no mph. km/h appears only in the conversion
  lesson, which teaches × 3.6, and as "(300 km/h)" next to the cruise speed. The cruise speed is
  300 km/h = 83.3 m/s, the owner's maximum.

## App name: Velocity Academy (18 November 2026)
The user found "Driftwing GP" didn't sound like an education game and chose **Velocity Academy**
from a list of ideas. The App Store name is **Velocity Academy: STEM Racing** (29 of 30 characters);
the home-screen name was first "Velocity" (longer names can be cut off under the icon); on 18 November 2026 the user chose "Velocity Academy". Bundle and
product IDs moved from `com.driftwinggp.*` to `com.velocityacademy.*` (nothing was registered in
App Store Connect yet). The playground scheme is "Velocity Academy". Internal names (ApexKit,
the apex-rush folder, StemRacing target) are unchanged.

## App name: Driftwing GP (November 2026)
"Driftwing GP" is already taken on the App Store, and the web game was renamed Driftwing GP. The iOS
app is now **Driftwing GP: STEM Racing** (home-screen name "Driftwing GP"), bundle IDs moved from
`com.apexrush.*` to `com.driftwinggp.*` (nothing was registered yet), and the playground is named
"Driftwing GP". Internal names (ApexKit, ApexCore, the `ApexRush` save folder, the repo folder) are
unchanged so code and existing saves keep working.

## Courses (November 2026)
The player picks a course: **Algebra 1, Physics Fundamentals, Physics Intermediate, Physics
Advanced** (the user's list). The original two worlds are Physics Fundamentals; each new course
has one world of four lessons and two races, and each lesson reuses a tested driving activity
with new concept cards and questions (answers checked by arithmetic in the build script and the
"every lesson's activity passes" test).
- **Pricing (asked and approved):** still one purchase. The first world of every course is free;
  the purchase unlocks every other world in every course. The free worlds race on free tracks, so
  three tracks joined the free set (Overclock, Quarry Hollow, Orbit Station).
- **One free world in total (asked for, 18 Nov 2026):** the free world is World 1 of the course
  where the player finishes their first lesson; until then any course's World 1 can be tried, and
  the other courses' World 1 then needs the purchase. Saves that had already started several free
  worlds keep them (`ProgressEngine.freeCoursesChosen`), so nobody loses progress in an update.
- **Content depth (asked and approved):** one full playable world per new course now, not
  "coming soon" placeholders, which App Review rejects (guideline 2.1, incomplete apps).
- In code a course is a `Curriculum.Subject`, because "course" already means a race track.
  Progress unlocks in order within each course; saves from before courses load into Physics
  Fundamentals (`subjectID` is optional).
- The playground stays on Physics Fundamentals only (its demo nodes), so it still fits the Swift
  Student Challenge's 3 minutes and skips the course page.
- The Intermediate and Advanced force sums treat the car as 800 kg and say so on the card, since
  the arcade physics has no mass.

## Reading time and three tries (November 2026)
- **Reading time (user's request):** each concept card's Continue unlocks after its reading time:
  words ÷ 2.2 per second, +4 s for a formula, +3 s for a worked example, × lesson importance
  (light 0.75, normal 1, key 1.35), kept to 8–60 s. Importance is tagged per lesson in the
  curriculum. The playground skips it so the demo stays within 3 minutes.
- **Three tries (user's request):** a check question allows three tries. A miss shows a hint
  (the question's formula, or the lesson's formulas); a right answer on any try shows the
  explanation. After three misses the player sees the worked solution and can't move on: "Try a
  new one" gives the same question with new numbers (templates in `retries`, filled by `Expr`;
  concept questions have authored alternates), with three fresh tries, until they get one right.
- Hearts: a heart is lost only when all three tries of a version miss, not on every wrong try, so
  the extra tries don't drain hearts. Only questions solved on the original version count towards
  the lesson score. Spaced review uses the same rules and still costs no hearts. Predictions before
  a drive stay one-shot guesses.

## Think before you drive (November 2026)
Every lesson now asks for a number before its drive (user's request: "do both" of the top two ideas).
- **Predictions:** 13 lessons gained a prediction ("Guess how many seconds the sprint will take").
  Estimates have no `value`: the guess is locked in, not marked, and the results screen shows it
  next to the run's measurement (`ActivitySpec.predict.measure` → `ActivityRun.measured`) with
  0–3 stars (within 5 / 15 / 30 %). Three stars earn the lesson's bonus XP. Predictions with an
  exact answer (stopping distance, grip) stay marked.
- **Maths-driven drives:** a new `timedRun` experiment: type the speed for "600 m in exactly 20 s"
  (Algebra, v = d ÷ t) or "one 1,005 m lap in 25 s" (Advanced vectors); the car starts at that
  speed and holds it, and arrives on time only if the maths is right (±1 s). Advanced kinematics
  became "Brake on the line" (stop from 40 m/s at 16 m/s²: v² = u² + 2as gives 50 m).
- Typed numbers (not sliders) for cruise and timed runs, so the answer is the player's own maths.
- A test checks every lesson has a prediction or a number to work out, and that every prediction's
  measurement is really measured. The playground's first lesson gains its prediction (about 15 s).

## Bigger courses, race tickets, warm-up, read-aloud (November 2026)
- **Courses extended (user: "extend the courses a lot… completely thorough and very long"):**
  every course now has 20 lessons: Algebra 1, Intermediate and Advanced have 5 worlds each,
  Fundamentals 4 (its first two worlds have 6 lessons). That's 14 new paid worlds and 56 new
  lessons, each with cards, a prediction or a number to work out, four questions with hints and
  new-number retries, and two races per world on the paid tracks. Written with
  `tools/content/` (see its README); the package tests drive every activity and race.
- **Race tickets (user's request):** each lesson finished (first time) earns a ticket for one race
  on any track. Pricing effect, flagged: a ticket lets a player try a track that otherwise needs
  the purchase, once per ticket. Free tracks stay unlimited (making them cost tickets would drop
  an existing feature).
- **Daily warm-up:** five fresh-number questions a day from the course's weakest topics.
- **Read aloud:** cards and questions can be read by the device's built-in voice (offline).
- Fixed: consecutive "Try a new one" versions could repeat the same numbers (round seeds were a
  shifted copy of one random sequence); a test now checks versions change.

## App Store listing: Education, not Kids Category (November 2026)
The user chose the plain Education category (rated 4+). The Kids Category's oldest age band is 9–11,
but half the courses are labelled 11–14, which a reviewer could read as a mismatch. The app keeps
everything the Kids rules ask for anyway: no tracking or ads, no data collection, and a parental
gate in front of the purchase, Restore and the privacy link.

## Daily XP goal (18 November 2026)
A ring around the XP bolt on the map fills with today's XP; Settings offers Relaxed 20, Steady 40
(default), Keen 80 and Racer 120. The lesson, race, warm-up and practice result screens say when a
run crossed the goal, and two badges (reach it once, reach it on 7 days) reward it. Missing the goal
costs nothing: no lost streak, hearts or XP, so it nudges without nagging. Saves keep about two
months of daily XP; days before this update count as zero.

## Seven improvements (18 November 2026)
- **Fix your mistakes:** check questions missed on the first try come back with new numbers until
  solved without needing a new version. Kept per course, capped at 40.
- **Ghost:** the HUD shows the gap to your best run at every gate; one-lap and multi-lap ghosts are
  stored apart; a switch on the briefing turns the ghost off.
- **Boss races:** the last race of each world. A three-question pit stop takes 1 s off per answer
  right first time; the goal is silver (the race's own goal on sprints), easing to bronze after two
  misses so a world can't become a dead end. Not in the playground demo.
- **This week (parent dashboard):** built from what the save already keeps (no mastery history),
  shared as plain text through the system share sheet.
- **Lab car setup:** engine force and mass (a = F ÷ m). A rear-wing option was dropped: grip doesn't
  raise cornering speed in this simulation, so downforce could only slow the car.
- **Slip hints:** a wrong typed number is checked against common slips (sign, rounding, ×2, 3.6,
  60/3600, powers of ten, flipped division, squares and roots).
- **Accessibility:** VoiceOver announcements in races, Reduce Motion respected everywhere, a
  "Larger lesson text" setting, 44 pt close buttons, titles that follow the text size (capped at
  1.5× for landscape phones). Apple's accessibility audit runs in the UI tests, without its contrast
  check, which gave different answers on identical screens.

## Weekly challenge and streak freezes (18 November 2026)
- **Weekly challenge:** one of the six free tracks each week, picked from the week number so it
  works offline and every player gets the same one; gold is the target; bests kept per week.
  Shown on the map once a lesson is done. New Weekly winner badge.
- **Streak freezes:** earned only by play (every third day the daily goal is reached), two at
  most, never sold. A freeze covers one missed day; the map shows saved freezes by the flame.

## App name: Formula Labs Education (18 November 2026)
The user renamed the app again. **In the app and on the web pages it's "Formula Labs Education"**
(title screen, certificate, privacy text, parent share text); **under the icon it's "Formula Lab"**,
which fits the home screen. "Formula Labs Education: STEM Racing" is 35 characters, over the App
Store's 30, so the **App Store name is "Formula Labs Education"** and "STEM Racing" stays in the app,
the keywords and the description. Bundle and product IDs moved from `com.velocityacademy.*` to
`com.formulalabs.*` (still nothing registered with Apple). The playground scheme is
"Formula Labs Education". The Velocity Academy section above is kept as history.

## More for players and parents (18 November 2026)
- Keyboard steering (← → or A/D, Esc pauses) on iPad/Mac; best times in the Garage.
- Badge paints: seven extra colours, each earned with a badge (never sold).
- Placement quiz on the course page (age + six questions; age caps the suggestion).
- Parent dashboard: start a course again or erase everything (confirmation first; purchases are
  the Apple ID's and untouched). Starting a course again also frees its free-world choice, so a
  parent could move the one free world to another course by giving up that course's progress;
  accepted as harmless.
- Certificates for every finished world as well as each course, shared as an image from the
  parent dashboard only (behind the gate, in keeping with the Kids rules on links out).
- Formula Book glossary (search covers every course); five-week activity calendar for parents.
- Optional daily reminder, set by a parent: a local notification, off by default, skipped on
  days already played, and only one ever scheduled, so it can't pile up.

## Players on one device (18 November 2026)

Up to four children can share one iPad or iPhone, each with their own progress, streak, badges,
settings and best laps. A parent adds, renames or removes players in the parent dashboard (behind
the gate). Players are a nickname plus an icon and colour, stored only on the device, so the privacy
answers don't change. With more than one player the app opens on "Who's playing?", and a player
button on the map switches; switching needs no grown-up.

- **The free world is per device, not per player.** Otherwise each new player could open a
  different course's free world, which would turn "one world free" into four. Once any player has
  chosen, every other player's free world is that course.
- **Purchases are per device** (they belong to the Apple ID), so everyone gets the unlock.
- **Old saves:** the first player keeps `progress.json` and `Ghosts/` where they were, so updating
  the app loses nothing. Other players live in `Players/<id>/`.
- **The daily reminder follows the player who used the app last.** One reminder per device keeps
  notifications from piling up.
- "Erase everything" and "Start a course again" act on the player being shown, and say so.

## Puzzle of the day (18 November 2026)

One harder word problem a day that joins up topics the player has already met: speed with units,
acceleration with stopping distance, slope with "when is the tank empty", and so on. There are 26
puzzles across the four courses, each a number template like the lessons' new-number versions, so
the numbers change every day and after three misses, and the explanation shows every step. A
puzzle is offered only once all of its topics have been started, from the current course first.
Solving it without needing new numbers gives 20 XP (8 XP for finishing anyway) and counts towards
the new Puzzler badge (5 solved). Mistakes don't cost hearts and aren't added to "Fix your
mistakes", because puzzles are meant to be a stretch.

## Formula Book: Try it (18 November 2026)

Eighteen Formula Book pages have a "Try it" button: sliders for each quantity in the formula, the
answer in big numbers, the working filled in live ("d = v² ÷ 2b = 20² ÷ (2 × 8) = 25 m") and one
thing to try ("double the speed and the braking distance goes up four times"). It uses the same
expression engine as the questions' new-number versions, so the working and the answers can't
disagree. It shows only on pages the player has written (lessons finished).

## Practice sheets, player summaries, audit of the newer screens (19 November 2026)

- **Printable practice sheet** (parent dashboard): ten questions with new numbers from finished
  lessons, hardest topics first, a challenge puzzle when one fits the course, and an answer key with
  the working on its own page, so it can be torn off. It's a PDF made on the device and shared through
  the system share sheet (print, save, AirDrop), behind the parental gate like the other sharing.
  Prediction questions are left out because they're answered by driving.
- **Players list** shows each child's XP, streak, steps and when they last played.
- **Post-race driving tips were considered and dropped:** with tilt-only steering the car brakes
  and accelerates by itself, so braking or speed advice would describe the autopilot, not the child.
- The accessibility audit now also covers Who's playing, Try it and the puzzle. It found a clipped
  footnote and a fixed-size number, both fixed.

## Adaptive numbers and animated worked examples (19 November 2026)

- **Adaptive numbers.** New-number versions are picked by how the topic is going: under 60% right
  (or mastery 0–1 after four answers) they come from the lower, rounder part of each template's
  range; at 85%+ with mastery 3+ from the upper, less tidy part; otherwise the whole range. After
  three misses the next version always tries friendlier numbers, and the solution says so. The
  authored first version of each lesson question never changes, so lessons still teach the same way.
  It applies to warm-ups, mistakes, boss pit stops, puzzles and practice sheets.
- **Watch it worked out.** After three misses the solution has a replay: one sentence at a time, each
  calculation building up one "=" at a time, the question's numbers in yellow and each new result in
  green, under the topic's moving diagram. It auto-plays (a beat every 1.3 s) with Pause and Next
  step; with Reduce Motion it waits for Next step. It's built from the existing explanations, so all
  questions in all four courses have it with no new content to write.

## Lab experiments (19 November 2026)

The Physics Lab has an Experiments bench next to "drive a lap": Ledge jump (speed, height and
gravity → landing distance), Braking (speed and braking → stopping distance), Hill roll (height and
mass → speed at the bottom) and Corner (speed, radius and grip → does it make it?). The child sets
the numbers, types a prediction (or picks yes/no for the corner), then watches the run drawn from
the equations of motion, with their guess marked on the ruler. The result card says how close they
were (within 10% is great, 25% close), shows the formula with their numbers and one thing to try
next (change the mass on the hill: nothing changes). A good prediction gives 3 XP, at most five
times a day so the bench can't be farmed, and five count towards the new Scientist badge. Long runs
play faster (shown as "×4 speed") so none takes more than about five seconds.

## Challenge mode for the Swift Student Challenge (20 November 2026)

The rules ask for an app that "can be experienced within three minutes". The full app can't, so
the playground now opens in Challenge mode: one guided path, one obvious button per screen.
(1) the "What is speed?" lesson with its Drag Strip sprint, cut to one question; (2) the Lab's
ledge jump with Moon gravity, prediction first; (3) one jump question with "Watch it worked out";
then an outro with the app's size and "Explore everything", which opens the full curriculum (all
four courses, everything open) instead of the old two-lesson demo. The old onboarding-and-map demo
and its outro card are gone. The App Store app is unchanged.

## Daily play limit and review-first warm-ups (21 November 2026)

- **Daily play limit** (parent dashboard, off by default; 15–120 minutes per player). It is checked
  only on the map between activities, so a lesson or race in progress always finishes. When it's used
  up, a friendly "Time for a break!" screen shows today's XP and streak and an off-screen idea; behind
  the parental gate a grown-up can add 15 minutes for today or open the settings. Extra time lasts for
  the day only. Never applies in the playground.
- **Warm-ups follow spaced review:** topics whose review date has come are asked first (most overdue
  first), then the weakest topics, so the Leitner schedule actually drives daily practice.

## Look and feel pass (22 November 2026)

- The map's "next" ring and NEXT tag are driven by a TimelineView clock instead of repeatForever
  animations, which also replayed layout moves and left the ring drifting off the node.
- Map trails between nodes are little roads (asphalt, dashed centre line, gold kerbs once done).
- The Lab stage is a scene: Earth dusk sky or a starry Moon sky with Earth in it, grass or regolith,
  a rock cliff with a striped lip, a grassy hill, red-and-white kerbs on the corner, a parked car
  before the run and a dust puff where a jump lands.
- Lessons: scrolling content fades out at the bottom edge instead of being cut off; the progress bar
  is glossy and springs forward. Results lead with the guess-vs-measured card, and each measurement
  has its own icon (stopwatch, speedometer, ruler, jump).
- Race HUD: dark-glass panels with a light edge, and a speed dial beside the speed readout.

## Pit Stop Sprint (24 November 2026)

- A 60-second arcade round on the map (once the first node is done): quick mental physics with four choices, covering m/s ↔ km/h, minutes → seconds, speed, distance, time, acceleration and force, with friendly numbers.
- The wrong choices are the usual slips (×2, ×3.6, flipped, multiplied instead of divided), so guessing fast is a trap. A wrong answer costs 3 seconds and shows the working of the one just missed; every fifth right answer in a row scores double.
- Best score is kept per player. Only the first round each day earns XP (2 per point, at most 20), so it can't be farmed; later rounds are for beating your best.
- The end screen lists up to three skills missed in the round ("Worth another look").
- Questions come only from topics the player has started: units and speed from the first lesson, acceleration and forces once those lessons are begun. The intro names today's topics.
- A "Quick thinker" badge for scoring 15 in one round, and the Sprint best on the parent dashboard.
- With several players on the device, the Sprint end screen shows a family board: everyone's best, highest first, and who hasn't played yet.
- Weight (W = m × g, with g = 10 N/kg) and kinetic energy (KE = ½mv²) questions join once those topics are started, so the later courses get Sprint questions of their own.
