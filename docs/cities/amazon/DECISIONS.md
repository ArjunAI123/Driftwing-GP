# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

**Files.** `places.ts`, `terrain.ts`, `land.ts`, `points.ts`, `routes.ts`, `roadDist.ts`, `checks.ts`, `sky.ts`,
`audio.ts`, `events.ts`, `radio.ts`, `kit.ts`, `index.ts`, the stubs `trees.ts`, `riverside.ts` and `art.ts`, the two
registry lines, and P1's test block. `docs/cities/amazon/p1/gen-places.ts` writes `GATE_LINES` and `ROOT_FINS` into
`places.ts` (re-run it if a route moves).

Decisions:
- **The height function** is LAYOUT 3.4's prototype, ported as is with CITY 4.1's changes; every height of CITY 4.2
  comes out within 0.01 m. The channels live in `places.ts` (`GORGE_CHANNEL` is the gorge's polyline; `GORGE` is
  the head pit as CITY 2.4 names it).
- **Zones and biomes.** `zoneAt` gives the seven zones; the kit's biome is `clearing` inside 85 % of a clearing's
  radius. The Mother Tree's glade makes (78, −508) a `clearing` to the kit (CITY 4.2's table still calls it terra:
  its zone is).
- **Themes** are `canopy` and `varzea` (CITY 5.1/5.2), not routes.json's `forest`. The circuit's gate uses
  routes.json's exact launch and landing x (−344.26, −115.74), which CITY rounds.
- **`roadDist`** measures to the centre lines of both routes, the sprint's run-off included (its legs re-walked as
  Track does). Distances are whole metres, bilinear between 4 m cells; worst error against brute force over 1,000
  points is 1.96 m (most of it the V of the distance at the line itself). It builds in about 100 ms in Node.
- **Check entries** (`checks.ts`, `CHECK_KINDS`, `CHECK_SIZES`) follow CITY 7.2, with these changes:
  - Lily Lagoon's two poles stand on the old jetty's piles, in the flooded forest's water: `water: true`.
  - The Caiman Steps pool's sandbar lies wholly under the Canopy Stair's deck (in plan inside the corridor), so it
    has no caiman check disc: P5's caimans there should be swimmers (or none).
  - The Hollow's fifth flange (up the shell's top) is in `ROOT_FINS` with `onShell: true` and has no ground discs.
  - `ROOT_FINS`: 38 alley fins (8–16 m long, 2–6 m tall, ≥ 4.6 m beyond the corridor of **both** routes, none on
    the right bank at sprint 588–630, which is the Hollow Jump's crowd spot) plus five flanges. Yaw is
    `FixedProp.rot`'s: the fin runs along (cos yaw, −sin yaw).
  - **Not placed by the engine's placer** (its own 0.5 m margin over check-world's 4 m drops fixed props inside it, so
    neither check-world nor the tree placer sees them): the three platform trunks (4.15 m out), the north jaguar
    (4.2 m), the Leap's two poles (4.4 m). They are legal (≥ 4 m) and P1's test holds them to it.
  - **Open problem: the Brink anchors** (r 2.8 at CITY 2.4's spots) stand 2.9 m beyond Brink Bridge's corridor, under
    the 4 m rule. They are behind the bridge's wood rail while `BRINK_OPEN` is false. Moving them is P2/P4's call
    (or the lead's, to accept); P1's test pins them at > 2.5 m.
- **The stub kit** has three kinds (tree, shrub, rock) with a plain pick by biome, because the shared tests
  (`scenery.test.ts`, `scenery-float.test.ts`) need over 1,000 scenery items and some rocks and shrubs on every route.
  **P6: the six kinds must still include `rock` and `shrub`, or those shared tests fail** (ATMOSPHERE's six kinds
  have `rock` but no `shrub`; the understory could be named `shrub`, or the lead asked).
- **Tests and imports.** P1's block imports what it needs right above it as `p1`-prefixed namespaces and uses the
  test context's `expect`, so other blocks can import freely without clashing names.
- **Timing tests** take the best of three builds (a loaded machine made the first, cold build of the sprint 323 ms).
- **Time trials' expected targets** (GAMEPLAY 1.5, for the lead to compare): canopy [131500, 118500, 109500, 102000],
  várzea [136000, 122500, 113000, 105500].

**M1 runs** (8 December, the stub kit's build, Medium, `maxdt=0.5`, `autopilot=1`): `amazon-golden-canopy` reached
racing 9.7 s after Drive and the pilot won in 1:47.85; `amazon-firefly-night` reached racing in 10.4 s and the pilot
won its five laps in 4:30.99. No page or console errors. `scripts/playtest.mjs` always races the game's first event
(Japan's), so it doesn't exercise the Amazon; it was not run. Shots: `/home/user/shots-p1/m1-*.png`.

**Base measurement** (CITY 13.2, 8 December): stub art, `pick` returning `null` everywhere (a separate build, the
committed stub kit unchanged), no landmarks; `docs/cities/amazon/measure-plan.json`'s views, 1280 × 720, through
`scripts/measure.mjs`. Draws / triangles of the whole frame (`post.frameInfo`). `grid` places the player at s 0 and
then runs 12 frames, so its camera is at about road 240 with the field just ahead; `pack` caught the player at road
482 (in 300–620). No errors in any shot. Shots: `/home/user/shots-p1/base/`.

| View | Medium base | Medium cap − base | Low base | Low cap − base | High base | High cap − base |
|---|---|---|---|---|---|---|
| grid | 147 / 508 k | 53 / 117 k | 192 / 458 k | -17 / -98 k | 209 / 1184 k | 101 / -284 k |
| pack | 236 / 533 k | -36 / 92 k | 229 / 463 k | -54 / -103 k | 385 / 1065 k | -75 / -165 k |
| alley | 83 / 335 k | 117 / 290 k | 73 / 279 k | 102 / 81 k | 133 / 767 k | 177 / 133 k |
| stair | 114 / 407 k | 86 / 218 k | 104 / 341 k | 71 / 19 k | 144 / 894 k | 166 / 6 k |
| leap | 110 / 365 k | 90 / 260 k | 101 / 320 k | 74 / 40 k | 138 / 754 k | 172 / 146 k |
| lagoon-night | 238 / 375 k | -38 / 250 k | 227 / 320 k | -52 / 40 k | 396 / 817 k | -86 / 83 k |
| storm-stair | 99 / 516 k | 101 / 109 k | 88 / 386 k | 87 / -26 k | 165 / 1316 k | 145 / -416 k |

**Against the lead's budget update (8 December, 01:36).** The brief's absolute caps are on hold; the Amazon keeps its
own share within CITY 13.1 (about 85 draws and 285 k a view; the forest ≤ 50 draws and 200 k with shadows) and its
Medium totals at or under Japan's same views. Japan measured in the same run (full city, Medium):
`japan-golden-gates` grid 238 draws / 1010 k, pack 243 / 951 k.
- Room up to Japan's totals over the Amazon's base: **grid 91 draws / 502 k**,
  **pack 7 draws / 418 k**. Triangles have room for the full 285 k share
  everywhere; **draws at `pack` do not**: the base there is already 236 draws (the five rivals bunched in
  view, their shadows and tyre effects), so the Amazon's 85-draw share would take `pack` to about
  321, over Japan's 243.
- `lagoon-night` is also a heavy base (238 draws on Medium, 396 on High) with only stub
  art in view: the night's headlights and post passes; worth a look by the lead.
- Under the old absolute caps, the Medium shares (cap − base) at `grid` (53 draws, 117 k) and `pack` (−36 draws,
  92 k) were far under 70 draws / 220 k; `lagoon-night` too (−38 draws). So: **P6's forest cannot have 200 k at the
  grid or the pack under the old caps**; under the update it can, if the draws stay inside Japan's totals at `pack`.
- Low's base is already over Low's old draw cap at `grid`, `pack` and `lagoon-night` (192, 229, 227 against 175).


## P2

(nothing yet)


## P3

(nothing yet)


## P4

(nothing yet)


## P5

- **Files.** `riverside.ts` (pure) holds every position: `BOATS`, `STANDS`, `crowdGroups(track)`, `allCaimans`/`caimans(track)`,
  `lilyPads`, `FLOCKS`, `lamps(track)`, `riverFixed`, `riverWants`. It measures clearance itself (check-world's brute force:
  `roadGap`, `glideGap`) because importing `sceneryLayout` from the kit makes an import cycle that breaks when an art module
  is loaded first.
- **Check entries.** Boats (`riverboat`, r 12.3, water), each stand as a chain of discs (`stand`, r depth/2 + 0.3; the lagoon
  platform's on water) and every caiman (`caiman` with its own radius 1.9 × scale; swimmers water, the falls pool's
  underGlide) go to check-world. `buildProps` draws only `DRAWN_PROPS` (canoe, driftwood, net-rack, ruin-block, stele,
  snag), merged into one solid mesh plus one leaf mesh (the nets): 2 draws.
- **Moves.** The start's east stilt stand sits at x 108.8, not 108, so its footprint keeps the placer's 4.5 m. Riverboat 1 is
  at (1,360, 405), not 412, so its plank gangway reaches the sand. Canoe and driftwood radii are 3.3 and 3.0 m (LANDMARKS'
  1.2 and 1.5 can't hold a 6.5 m dugout or a 4–6 m log; driftwood is 4–6 m, not 4–12).
- **Crowds** (104 figures, 11 groups, counts as 9.2; Low every other one): stand figures on the stands' terraces; road groups
  5.6–6 m past the corridor. The Leap's lip figures stand on P1's six `leap-crowd` discs. The Root Hop group stands at s 742–760
  (not 740) beside P1's root ends. Figures are 72-triangle boxes; one in five holds a banner (chevrons or stripes painted on a
  64 × 320 canvas; no text calls). The cheer uses the camera's distance (40–60 m) as the car's.
- **Caimans** (owner's brief: crocodiles below the bridges must read). 37 per route on the seven sandbars (Caiman Crossing 8:
  6 basking under the plank bridge plus 2 swimmers; the Caiman Steps pool under the Canopy Stair holds 5 swimmers only, on both
  routes: the road sweeps its sand). 285 / 115 triangles (spec 192 / 92), 3.1–4.1 m (spec 2.4–3.8): bigger and richer so they read from the
  deck — dark crossbanded back on pale sand, a saw-edged double scute ridge on the tail, raised yellow eye bumps, the head
  lifted in a basking gape over a pale mouth with teeth. Medium+ animate head (20 s) and tail; Low static, LOD1 body.
  Eyeshine is its own additive instanced draw, hidden by day (`atm.lights` > 0.05), with glints on Medium+. Swimmers lie at
  y −0.38: back and eyes out of the water.
- **Lilies:** 300 pads (Low 150), 21 triangles each with the V-notch, 25 flowers (12 triangles; none on Low) turning pink after
  18.9 h; every pad ≥ 8.6 m + its radius from the Lily glide line; one merged draw with drift in the shader.
- **Macaws:** 3 flocks (8, 6, 7) flying elliptical loops in the vertex shader (1 draw, not frustum-culled); Low the start's
  flock only. No scripted 4–6 s crossing (no race clock in an extra): the start flock's lap is 48 s.
- **Shots** (`/home/user/shots-p5/`, Medium): caimans read clearly from the Caiman Crossing deck and from the creek under
  it (`caiman-deck`, `caiman-low`); eyeshine shows at night (`caiman-night`). Whole-frame draws in those views 114–350
  are mostly other packages' and the stub trees; P5's own: crowds 2, caimans 1 by day (+1 eyeshine at night), lilies 1,
  macaws 1, props 2. Lily pads were raised to y 0.1 after the first shots showed them under the ripples.
- **Lamps:** 10 beach torches (sprint, left, 4.5 m past the corridor) and the boardwalk lanterns (circuit, both sides, 1.2 m
  past the edge on posts from the water, none within 12.6 m of the Lily glide line: 31 of the planned 40). The Lily gate's
  jetty is P3's gate dress (6.2); the lagoon platform has its own ladder, net rack, floats and two tied canoes.



## P6

(nothing yet)


## P7

(nothing yet)


## P8

(nothing yet)
