# Everest: engine changes

One section per package. Each change: the file, what was added, its size, and why the default is inert
for every other city (BUILD-BRIEF section 3; CITY.md 2.3).

## P1

### E5: `RouteDef.carveZones` (route-shaped terrain carve)

- **File:** `src/world/track.ts` (about 55 lines added, 3 changed).
- **What:** a new optional `RouteDef.carveZones?: CarveZoneDef[]` (`{ from, to, floor?, cutFade?, side? }`, road
  metres). Inside a zone the carve's level ground reaches at least `floor` metres from the centreline, and cuts rise
  to the land over `cutFade` metres instead of `min(5 + 0.9 x height, 45)`; both blend back over 10 m past each end,
  on the zone's side (`'left'`, `'right'` or both). `Track.computeCarve()` precomputes it per sample and side into
  three small `Float32Array`s (after the widths, and again after the run-off), so `terrainHeight` costs one array
  read more.
- **Why:** the Everest cave is a trench the carve cuts through the spur; E5 gives it near-vertical walls and a floor
  as wide as the Blue Cathedral (96 m), and keeps the Sky Ledge's 45 m cut a sheer rock wall (CITY.md 6.2).
- **Inert by default:** without `carveZones` the arrays stay empty, `terrainHeight` takes exactly the old path (same
  edge, same fade), and nothing else reads them. No other city sets the field. Measured on the sprint: the gates'
  apexes are unchanged with and without the zones (6.63 and 8.48 m).
- **Fallback:** remove the `carveZones` line from `everest-windhorse`; the cave then uses the default trench
  (CITY.md 6.3).

## P2

(No engine changes yet.)

## P3

(No engine changes yet.)

## P4

### E14: `CityKit.gantry` (the gantry beam's clearance)

- **Files:** `src/cities/types.ts` (one optional member, 2 lines), `src/world/gantry.ts` (an import, a 4-line
  `gantryClear(city)` helper, `CLEAR` exported, one line changed in `buildGantry`).
- **What:** `CityKit.gantry?: { clear?: number }`, the start and finish beams' underside over the road. `buildGantry`
  reads `gantryClear(track.def.city)`, which is the kit's `gantry.clear` or `CLEAR` (5.8 m).
- **Why:** Everest's board sits at 8.5 m so the summit shows under it from the front row (LANDMARKS 12.1, CITY.md
  8.2 change 9). Everest's `kit.ts` sets `gantry: { clear: 8.5 }`.
- **Inert by default:** a kit without `gantry` gets 5.8 m, the old constant, so every other city's gantry is built
  exactly as before. The P4 test block pins 5.8 for every other city.
- **Fallback:** drop the `gantry` line from Everest's `kit.ts`; the board then hides the summit's tip from the front
  row's chase camera.

## P5

(No engine changes yet.)

## P5b

(No engine changes yet.)

## P6

(No engine changes yet.)

## P7

(No engine changes yet.)

