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

**Base measurement** (CITY 13.2: stub art, `pick` returning `null`): see below.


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
