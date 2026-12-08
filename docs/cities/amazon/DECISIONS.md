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

(nothing yet)


## P6

(nothing yet)


## P7

(nothing yet)


## P8

(nothing yet)
