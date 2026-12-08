# Swift Student Challenge checklist and 3-minute demo script

The submission is `ios/Playground/StemRacing.swiftpm`, an app playground built from the same code
as the App Store app (ARCHITECTURE.md §6, DECISIONS.md §3).

## 1. Rules to re-check when Apple publishes the 2027 terms (usually February)

These held in recent years; confirm each against the new terms before submitting.

- ⬜ **Eligibility:** 13 or older (or the minimum age in your region), enrolled in school or an
  accredited STEM programme, or recently graduated, and not employed full time as a developer.
- ⬜ **Individual work.** The playground must be your own work. If anyone helped, say how in the
  written answers. Keep notes of what you designed and why (this repo's history helps).
- ⬜ **Format:** a ZIP of the `.swiftpm`, at most 25 MB. ✅ Currently **129 KB** zipped.
- ⬜ **Runs in** Swift Playgrounds (current version) **or** Xcode (current version); say which you
  tested in. ✅ Uses only Apple frameworks, `AppleProductTypes`, iOS 18.
- ✅ **Offline:** no network code at all; curriculum JSON is bundled.
- ✅ **Experienced in about 3 minutes:** Challenge mode, a guided three-step path (see §3).
- ✅ **No third-party assets:** cars and courses are procedural; the CC BY 4.0 car model used by the
  web game is not in the playground. Course layouts are original Formula Labs Education designs.
- ⬜ Written answers (what it does, technologies, who it's for, what you'd do next): draft in §4.

## 2. Preparing the ZIP

```sh
cd ios
tools/sync-playground.sh          # copy the shared code in
tools/sync-playground.sh --check  # should print "playground is up to date"
tools/test.sh                     # 64 package tests
```

Then:

- ✅ Builds and runs from the command line (scheme "Formula Labs Education"):
  `xcodebuild -scheme "Formula Labs Education" -destination 'generic/platform=iOS Simulator' build` (November 2026).
- ⬜ Open `Playground/StemRacing.swiftpm` in **Xcode**; run on an iPad simulator and an iPhone
  simulator. In the Simulator there's no motion sensor, so steering automatically switches to
  holding the left or right half of the screen.
- ⬜ Open it in **Swift Playgrounds on an iPad**; run it there with tilt.
- ⬜ Time a full run with a stopwatch: it must fit in 3 minutes for someone who has never seen it.
- ⬜ Zip the `.swiftpm` folder itself (not `ios/Playground`), excluding `.build`.

## 3. The 3-minute demo script (Challenge mode)

The playground opens in **Challenge mode** (`ChallengeView.swift`): a guided path through the
app's best moments with one obvious button on every screen, then "Explore everything" opens the
full app with all four courses. Steering help starts on, and the car works its own pedals, so
nobody gets stuck. The UI test `testChallengeModeRunsStartToFinish` walks it end to end; answering
instantly it takes about **71 s**, so the rest of the three minutes is the judge's own reading
and thinking.

| Time | Screen | What happens |
|---|---|---|
| 0:00 | Intro | "Can you predict what a racing car will do?" Three steps shown; how to steer. One tap. |
| 0:15 | Step 1: lesson cards | *Speed is distance per second*, with a worked example; *average vs. right now*. |
| 0:40 | Predict | "Guess how many seconds the 1,700 m sprint will take." Lock in. |
| 0:50 | Drag Strip sprint | The car accelerates by itself for 1,700 m (about 21 s plus the countdown); the judge only steers. |
| 1:15 | Results | Their time, average speed worked out (≈ 1,698 m ÷ 21 s ≈ 81 m/s), top speed, how close the guess was. |
| 1:30 | One question | 1,700 m in 20 s → 85 m/s, then a short "Perfect lesson" summary. |
| 1:45 | Step 2: Jump on the Moon | Gravity is set to 1.6 m/s². Predict how far a car flies off a 10 m ledge at 20 m/s, run it (≈ 70.7 m), see the guess on the ruler and the formula with their numbers. One tap on **Try Earth gravity** reruns it at 9.8 m/s² (≈ 28.6 m) over the Moon jump's faint trail, and the coach compares the two. A progress bar across the top shows the three steps. |
| 2:25 | Step 3: one question | "In the air for 0.6 s at 70 m/s: how far?" (42 m), then **Watch it worked out** replays the solution step by step. |
| 2:45 | Outro | Their own results (sprint check score, Moon guess vs. landing, the Earth comparison, the question), the size of the full app (lessons, courses, tracks, experiments), **Explore everything** or **Start over**. |

The lesson's check is cut to its first question in the playground (`Curriculum.challengeEdition()`),
and the lesson summary hides the race ticket there.

## 4. Written answers: talking points

- **What it is:** a racing game where the physics *is* the lesson. The activities run on the same
  deterministic simulation as the races, so a prediction (stopping distance, minimum jump speed) can
  be tested against what the car actually does.
- **Swift and frameworks:** SwiftUI for every screen; RealityKit (`RealityView`) for the 3D race,
  with every mesh and texture generated in code from the track data (no model or image files):
  seeded scenery per course theme, a far horizon ring, sign boards drawn with CoreText that show
  the lessons' formulas, particle boost flames and grounding shadows; Swift Charts for v–t
  graphs; CoreMotion for tilt steering (calibrated neutral, dead zone, response curve, both landscape
  orientations); AVAudioEngine for synthesised sound; Swift Testing for 64 tests.
- **Engineering story:** ported a JavaScript physics engine to Swift and proved it identical with
  golden tests (bit-exact geometry, bot laps to a millionth of a second), including reproducing V8's
  `Math.hypot` so rounding matches.
- **Honesty about the physics:** where the game is arcade (gravity of 24 m/s², forgiving landings,
  simple grip), the lesson says so on screen instead of hiding it, and the tests check every
  formula the lessons quote against the simulation.
- **Who it's for:** 9–11-year-olds, plus anyone who learns better by doing. Accessibility: steering
  help up to fully automatic, no pedals or buttons at all (tilt only), VoiceOver labels, large tap targets.
- **What's next:** more worlds (momentum and collisions with a realistic bumper lab, ratios via gear
  ratios), lessons on the other 14 courses (they're already free races), and a classroom mode.
