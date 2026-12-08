# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

(nothing yet)


## P2

(nothing yet)


## P3

(nothing yet)


## P4

(nothing yet)


## P5

(nothing yet)


## P6

**Files.** `trees.ts` (the kit and `pick`), `art/trees.ts` (the six kinds), `art/shell.ts` (the canopy shell), E5 in
`src/cities/types.ts`, `src/world/scenery.ts` and the new `src/world/sceneryTrees.ts` (ENGINE-CHANGES.md ## P6), and
P6's test block.

Decisions:
- **The understory's kind id is `shrub`** (the shared `scenery-float` test needs `shrub` and `rock` on every route).
  The kinds: `kapok` 610/164 triangles (49.4 m), `canopy` 308/82 (28.6 m), `palm` 376/78, `shrub` 112/40 (thinned,
  step 3: flat paddles, four ferns), `strangler` 344/86, `rock` 80/20. Every LOD1 keeps its LOD0's crown lumps
  (same centres and radii, icosahedra of detail 0 or octahedra).
- **Towering:** kapok trunks 1.45 m at the foot with 7.5 m fins; canopy trees' crowns deeper (×0.85 in height, not
  ×0.62) plus a lower side lump at 12 m as a sub-canopy; far-band emergent kapoks at 0.05 a candidate.
- **`pick`** is ATMOSPHERE 3.3 with CITY 10's additions: only `shrub` and `rock` within 34 m of a ramp flight's
  road (25 m past the corridor edge) and inside `CLEARINGS` (full radius); near forest thinned to 75 % within 150 m of
  sprint 250–624 and 1,150–1,585 (step 4, by a position hash so the kinds keep their shares); understory to 30 m
  (step 3). **The far band's canopy pokers are cut on every preset** (step 2: the kit cannot tell the preset; the
  shell carries the crowns there), far kapoks kept. Flooded-forest canopy trees are scaled ×0.78 through `scale`
  (the engine gives every kind the same stretch, so `pick` remembers the biome for the `scale` call that follows it).
- **`roadDist`**: `trees.ts` builds its own 8 m grid of distance to both routes' centre lines (P1's `roadDist.ts` was
  not in `amz-p1-api`); the shell reads it too. Swap to P1's at P8 if wanted.
- **E5 and tree-by-tree drawing.** With E5's per-kind distances on the base's 160 m cells the forest measured 44–59
  draws and 450–565 k triangles on Medium (cells keep a kind detailed while its nearest tree is near; 320 m cells cut
  draws but cost more triangles). So the kit sets `perTree`: each kind is one detailed and one simple mesh, refilled
  each frame with the trees in view, each tree at its own LOD distance. LOD distances as CITY 2.3 (kapok 120, canopy
  160, palm 110, strangler 120, shrub 70, rock 50 m); shadow LOD past 60 m.
- **Step 5 taken**: palms and figs are shadowless (casters: kapok and canopy), because `pack` has no draws to spare
  (P1: base 236 against Japan's 243). Step 6 (shell nearer) not needed.
- **The shell**: 36 m grid (72 on Low), holes under 110 m from a road, where `canopyTop` is 0 or the canopy is under
  10 m over the ground (the face); hole corners drop to ground + 3 m. 1 draw, about 21 k triangles, receives shadows,
  casts none. Crown atlas painted on the first `shell()` call.

**Measured** (`measure.mjs` with a step that hides the scenery and the shell for one frame and diffs, 1280 × 720,
golden canopy; before step 5; the forest's numbers include the shell's 1 draw / ~21 k; diffs between two frames, so
`pack`'s draws carry some of the moving field's noise — the most the forest can draw is 12 + 6 + 8 + 1 = 27):

| View (Medium) | Whole frame | Forest + shell |
|---|---|---|
| grid | 195 / 656 k | 22 / 146 k |
| pack | 250 / 651 k | 35 / 201 k |
| alley | 104 / 464 k | 19 / 151 k |
| stair | 131 / 497 k | 16 / 88 k |
| leap | 120 / 426 k | 7 / 50 k |
| plateau (s 1,800) | 102 / 488 k | 9 / 52 k |
| far (grid, looking north) | 275 / 731 k | 17 / 117 k |
| alley, Low / High | 91 / 316 k; 169 / 1,059 k | 16 / 55 k; 30 / 340 k |

Step 5 then took 4 shadow draws and about 10 k shadow triangles off every view (the Node model, which reproduces
`scenery.ts` exactly minus the GPU: pack 13 forest draws and 127 k without the shell). With cells, before
`perTree`: grid 59 / 565 k, pack 58 / 480 k, alley 44 / 455 k. High's alley (340 k) is over its share: High wasn't
given one by P1 that fits, and its triangles are the base's problem first (P1: High's base is over the old cap).
**LOD-pop pair**: `lodpop-a`/`-b`, the camera 10 m apart in Buttress Alley (shots in `/home/user/shots-p6/m3/`):
no visible pop at the kapok's 120 m swap. **Open:** the forest interior reads tall but open (trunks and bare laterite
between them); a denser look needs more triangles, which `grid` has room for but `pack` does not.


## P7

(nothing yet)


## P8

(nothing yet)
