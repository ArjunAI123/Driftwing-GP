# App Store submission checklist: Formula Labs Education: STEM Racing

Status key: ✅ done in the repo · ⬜ to do · ⚠️ blocker

## 0. Before anything else

- ✅ **Xcode installed** (27.2). The app builds with no warnings and runs in the iPhone simulator;
  the 3 UI tests pass (onboarding into the first lesson, the first race, the parental gate), and so
  do the 64 package tests. Not yet tried: a real iPhone or iPad (tilt, frame rate, audio).
- ⬜ `cd ios && xcodegen` (already generated; rerun after editing `project.yml`), open
  `StemRacing.xcodeproj`, set **DEVELOPMENT_TEAM** and confirm the bundle ID
  `com.formulalabs.stemracing` (change it in `project.yml` if you own a different prefix).
- ⬜ Build and run on a **real iPhone and iPad**. Check: tilt steering in both landscape
  orientations (the axis mapping is unit-tested but not yet confirmed on hardware), frame rate on the
  oldest supported device (iPhone XS / A12), and audio.
- ⬜ Run the tests: ⌘U on the `StemRacing` scheme (package tests + UI tests). On a Mac without Xcode:
  `ios/tools/test.sh` (64 package tests, all passing).

## 1. App Store Connect record

| Field | Value |
|---|---|
| Name (≤ 30) | Formula Labs Education (22; with ": STEM Racing" it would be 35, over the limit) |
| Subtitle (≤ 30) | Race real physics, learn maths |
| Primary category | Education |
| Secondary category | Games › Racing |
| Kids Category | **No.** Listed in Education with a 4+ rating, so ages 8–14 are described honestly (the Kids Category's oldest band is 9–11, but Algebra 1 and Physics Advanced are for 11–14). The app still follows the Kids rules below. |
| Price | Free (with one in-app purchase) |
| Bundle ID / SKU | com.formulalabs.stemracing / FORMULALABS-STEM-1 |
| Copyright | 2026 (your legal name) |
| Support URL | ⬜ publish `ios/web/support.html` (fill in the `[CONTACT EMAIL]` placeholder) |
| Privacy policy URL | ⚠️ **required for every app.** `ios/web/privacy.html` is written for this app: fill in `[DATE]`, `[DEVELOPER NAME]` and `[CONTACT EMAIL]`, publish it, and put the same URL in `AppConfig.privacyPolicyURL` (`ios/App/StemRacingApp.swift`; a placeholder now). Don't reuse the web game's `privacy.html`: it describes Firebase and ads. |

The two pages are plain static HTML with no scripts, fonts or trackers. Any static host works,
e.g. copy them into `firebase/public/stem-racing/` and deploy (Firebase serves real files before
the web game's catch-all rewrite), then use `https://<your site>/stem-racing/privacy.html`.

**Promotional text (≤ 170):** Race a supercar, a rubber duck or a mouse in a Formula car — and
learn speed, gravity and energy from the physics that drives it. No ads. No accounts.

**Description (draft):**

> Formula Labs Education: STEM Racing is a 3D racing game where every jump, turn and boost is real maths and
> science you can measure.
>
> • Pick your course: Algebra 1, Physics Fundamentals, Physics Intermediate or Physics Advanced.
> 19 worlds and 80 lessons take you from speed and gravity through equations, functions, systems,
> exponents and quadratics, to Newton's laws, energy, momentum, waves and sound, projectiles,
> friction, circular motion and orbits.
> • Think before you drive: predict the result or work out the number the car will use, then race
> to find out. Three tries with hints on every question, then a worked answer and fresh numbers.
> • Read-aloud lesson cards, a daily warm-up from your weakest topics, and race tickets for every
> lesson you finish.
> • Every lesson has an in-race experiment: work out the cruise speed in km/h, choose where to brake to stop in a
> box, find the slowest speed that clears a canyon gap. The numbers come from the same physics
> that drives your car.
> • A learning path with streaks, XP, hearts and spaced review that brings concepts back just
> before they're forgotten.
> • Real racing: 17 courses (lava gorges, a giant gaming PC, an orbit station), nine cars from a
> Formula car to a rubber duck and a toaster, medals, and a ghost of your best lap.
> • Just tilt to steer: the car speeds up to 83 m/s (300 km/h) and slows for turns by itself. Adjustable steering help means every
> player can finish every race.
> • For parents: a dashboard showing mastery and accuracy for each concept, the topics worth
> practising, and time played. Up to four children can each have their own progress on one device.
> • Try the first world of any course; the course you start keeps its first world free, with its
> race tracks. One purchase unlocks all four courses: 18 more worlds (over 70 more lessons) and 11
> more race tracks, now and in future updates. No ads, no
> subscriptions, no accounts, no data collected.

**Keywords (≤ 100):** `physics,math,science,STEM,racing,kids,learning,speed,gravity,education,car,game,graphs`

## 2. Child safety (the app isn't in the Kids Category, but follows its rules: Guidelines 1.3 and 5.1.4)

- ✅ No third-party analytics or advertising. The package and app import only Apple frameworks.
- ✅ No data collection, no accounts, no network calls (offline-first; progress is a local JSON file).
- ✅ **Parental gate** before the purchase, Restore, and the only external link (privacy policy):
  `ParentGateView` (hold 2 s, then a multiplication written in words with a 3-digit answer, new
  problem on every miss). The unlock button only exists inside the gated parent dashboard; locked
  path nodes open the gate, not a purchase sheet.
- ✅ No links out of the app anywhere else; no social features; Game Center off (DECISIONS.md §6).
- ✅ COPPA: nothing personal is collected. Two things are typed or chosen on the device and never
  leave it: a player nickname (only when a parent adds a second player in the gated dashboard; the
  field says "Nickname") and an age band in the optional placement quiz, used once to suggest a
  course and not stored. No photo, no account. Because none of it is transmitted, "Data Not
  Collected" still applies.
- ✅ Hearts refill for free and are never sold. No consumables, no loot boxes, no timers that push
  purchases.

## 3. Age rating questionnaire (App Store Connect)

Answer **None / No** to everything:

| Question | Answer |
|---|---|
| Cartoon or fantasy violence | None (cars touch walls and slide; nothing is damaged or hurt) |
| Realistic violence, prolonged graphic violence | None |
| Profanity or crude humour | None |
| Mature or suggestive themes, horror or fear themes | None |
| Medical or treatment information | None |
| Alcohol, tobacco, drugs; simulated gambling; sexual content or nudity | None |
| Contests | None |
| Unrestricted web access | No |
| User-generated content; messaging or chat | No |
| Advertising | No |
| Parental controls | No (the parental gate protects purchases; it isn't a parental-controls feature) |
| Age assurance | No |
| Health or wellness topics | No |

This yields **4+**, which suits players aged 8–14.

## 4. App Privacy ("nutrition label")

- **Data Not Collected.** ✅ Matches `ios/App/PrivacyInfo.xcprivacy`: tracking `false`, no
  tracking domains, no collected data types, no required-reason APIs.

## 5. In-app purchase

| Field | Value |
|---|---|
| Type | Non-consumable |
| Product ID | `com.formulalabs.stemracing.unlock.allworlds` (matches `AppConfig.unlockProductID`) |
| Family Sharing | **Turn it on** for this purchase in App Store Connect (the unlock screen says it's shared with the family). |
| Reference name / display name | Unlock all courses |
| Description | Every world in every course, plus 11 more race tracks, now and in future updates. |
| Price | US$7.99 (suggested) |
| Family Sharing | On |
| Review screenshot | ⬜ the parent dashboard's purchase section (after the gate) |

- ✅ StoreKit 2 implementation (`ios/App/StoreEntitlements.swift`): purchase, `Transaction.updates`
  (Ask to Buy approvals and refunds), `currentEntitlements`, Restore via `AppStore.sync()`.
- ✅ Local testing: `ios/App/Configuration.storekit` is attached to the Run action of the scheme.
- ⬜ Create the product in App Store Connect and submit it **with** the first build.

## 6. Review notes (paste into App Review Information)

> Formula Labs Education: STEM Racing is an offline educational racing game for ages 8–14 (Education, 4+).
> There's no login, and the app collects no data.
>
> How to reach the in-app purchase: scroll the learning map to "World 2" of any course and tap its
> yellow "Unlock" button (or tap any locked lesson, then "Unlock everything"). It opens the App Store
> payment sheet directly; Ask to Buy is handled (the app says the request was sent and unlocks when it's
> approved). "Restore purchases" is on the unlock screen. There are four courses (switch with the
> coloured course button at the top left of the map). One world is free in total: World 1 of the
> course where the player finishes their first lesson (until then any course's World 1 can be
> tried). The purchase unlocks the other 18 worlds and 11 extra race tracks. Each finished lesson
> also earns a ticket for one race on any track. The parent dashboard (two-people icon) sits behind a
> simple grown-up check (hold for 2 seconds, then a multiplication written in words, e.g.
> "forty-seven times eight" → 376); it shows progress and the privacy policy link.
>
> Controls: tilt the device like a steering wheel; the car works its own gas and brakes. Without
> tilt (or by choice in Settings), hold the left or right half of the screen. In Settings,
> "Steering help: Steers for me" lets you finish any race
> without input.
>
> To see a lesson: tap the first star on the map. To try another course, tap the coloured course
> button at the top left. Each lesson is concept cards, a short race
> experiment, then 3–5 questions.

## 7. Screenshots plan

App is landscape on iPhone; iPad shots in landscape too.

| Device class (required) | Size (landscape) |
|---|---|
| iPhone 6.9" | 2868 × 1320 |
| iPad 13" | 2752 × 2064 |

Capture in the Simulator after a `-uitest-seed-race` launch (or by playing), with marketing captions
added afterwards. `ios/tools/RenderShot` renders clean 3D race frames on a Mac for backgrounds
(`swift run RenderShot jade-ruins-2 17 out.png duck "#ffcf1a"`).

| # | Screen | Caption |
|---|---|---|
| 1 | Race at speed on Red Rock, HUD showing m/s | Race real physics |
| 2 | Concept card "Speed counts squared" with the formula | Learn the maths behind every move |
| 3 | Results: speed–time graph with the area shaded | Your car draws the graph |
| 4 | "How slow can you go?" speed slider over the canyon gap | Experiment: find the slowest speed that clears the gap |
| 5 | Learning path with streak, hearts and XP | A learning path that keeps you coming back |
| 6 | Glider over Jade Ruins, rings ahead | Trade height for speed |
| 7 | Garage with the cars and stat bars | Nine cars, 24 stat points each |
| 8 | Parent dashboard (mastery stars, minutes chart) | Parents see progress by concept |

Optional app preview (15–30 s): onboarding → stop-in-the-box → canyon jump → path.

## 8. Final pre-submission checks

- ⬜ Archive (Product › Archive) and validate; upload with Xcode Organizer.
- ⬜ TestFlight on at least one iPhone and one iPad; play both worlds end to end.
- ⬜ VoiceOver pass on the path, a lesson and the questions (identifiers and labels are in place).
- ⬜ Dynamic Type at the largest size on the concept cards and questions.
- ⬜ Confirm no network traffic (Instruments › Network, or a proxy): there should be none.
- ⬜ Export compliance: `ITSAppUsesNonExemptEncryption = NO` is already in Info.plist ✅.

## 9. Testing on your own iPhone

**Free, today (no paid account needed):**
1. Open the project: `open ios/StemRacing.xcodeproj` (Xcode 27 is installed).
2. Xcode → Settings → Accounts → **+** → sign in with your Apple ID. Xcode creates a free "Personal Team".
3. Select the **StemRacing** target → Signing & Capabilities → tick *Automatically manage signing* →
   Team: *(your name) (Personal Team)*. If Xcode says the bundle ID is taken, change it to something
   unique like `com.yourname.formulalabs` for testing.
   To keep this when the project is regenerated, put your team ID in `project.yml`
   (`DEVELOPMENT_TEAM: "ABCDE12345"`); it's shown in Xcode → Settings → Accounts.
4. Plug the iPhone in with a cable, unlock it and tap **Trust** on the phone.
5. On the iPhone: Settings → Privacy & Security → **Developer Mode** → on (it restarts).
6. In Xcode's toolbar, pick your iPhone as the run destination and press **Run** (⌘R).
7. First launch only: if iOS says the developer isn't trusted, go to Settings → General →
   VPN & Device Management → your Apple ID → **Trust**.
8. Free installs stop opening after 7 days; just press Run again.

What to try: tilt steering (it can only be tested on a real device), frame rate in races, sounds and
read-aloud, the launch screen, and a full lesson. Run from Xcode, the **purchase** uses the test
configuration (`Configuration.storekit`): no real money, and Xcode's Debug → StoreKit → Manage
Transactions can refund or enable Ask to Buy.

**TestFlight (paid Apple Developer Program, $99/year):** Product → Archive → Distribute App →
TestFlight. Then install the TestFlight app on any iPhone or iPad and invite testers (family,
teachers, classmates) to play before you submit.
