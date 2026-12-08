# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

(nothing yet)


## P2

**The API** (`art/core.ts`, tag `amz-p2-api`) is section 3.4's, frozen. Additions, none of which change a signature:
- every Kit helper takes its options first: `kit.box({ tint, cell, mat? }, w, h, d, x, y, z)`; `ShapeOpts` is
  `PartOpts` plus `mat` (default solid; `cards` default leaf). The rest of each tuple is `lm/geo.ts`'s signature.
- `PartOpts.tint` may also be a colour function `(x, y, z, nx, ny, nz) => hex` per triangle, in the part's own
  frame (as `lm/geo.ts`'s `Col`); `moss` (normal-y threshold) bakes LANDMARKS 2.5's moss; `uv: 'world' | 'keep'`.
- `kit.at(matrix | null)` places every later add (a part builds in its own frame, then `at` puts it in the world);
  `kit.preset` is the quality (Low skips fringe cards: `kit.cards` draws nothing on Low).
- exported helpers: `hash`, `rng`, `V`, `limbPath`, `placeAt`, the raw shapes (`tubeGeo`, `blobGeo`, `finGeo`,
  `cardGeos`, `sagPath`, `prismGeo`, `latheGeo`), `MergeKit` (a Kit that counts and merges; tests use it),
  `partLod`, `nextLod`, `distToBounds`, `DISTRICT_BOUNDS` (from `places.ts`'s `DISTRICTS`), `CELL_TILE`.
- `art/materials.ts` exports `amzMaterials()` (a fresh solid/leaf/glow set over the shared atlases; the caller
  disposes it), `art/atlas.ts` exports `amzAtlases()`, the three painters and `PAINT_MS`.

**Cells.** `CELL` names all 46 `amz-atlas` cells (LANDMARKS 2.3's table, row by row, plus `plain` = 45, white) and
the 12 `amz-leafs` cells as `leaf*` (`leafKapok` 0 … `leafFloss` 11). Detail cells are light greys, so the vertex
colour (`tint`) gives the hue; the hull, stripe, row 4 (glows), the corner board and the streamer cells carry their
own colours and want a white tint. The textures are linear (no sRGB decode), so a grey multiplies directly; coloured
cells are painted pre-linearised. Default cell: `plain` (solid), `leafFill` (leaf).

**UVs.** Solid geometry gets uv in tiles from its world position by each face's main axis (tile metres per cell in
`CELL_TILE`, default 2 m); leaf geometry with its own uv (cards, streamers) keeps it over the whole cell; blobs use
world uv. The shader wraps uv inside the cell with `textureLod`, the mip level clamped to 4.

**Materials.** `amz-leaf` copies the scenery material's leaf light instead of importing `world/scenery.ts` (that
import would loop through every city's art), and changes the sway law: the districts are merged in world space, so
`aSway·y²` would swing a 150 m crown by metres; the reach is `aSway · 0.45 m`, phased per vertex. The night is
the world's `uLights` (CITY.md's `uNight`). The glow quads compute their radial falloff in the shader instead of a
64² texture (one texture fewer).

**Districts.** One merged mesh per material per LOD per district, all three LODs built at load (the giants take
about 0.1 s in Node). Glows come from each district's LOD0 build only. The LOD distance is from the camera to the
district's bounds (x, z). Shadow focus is the camera position (extras get no focus); the shadow-only copy is LOD1 on
layer 7, and the nearest two districts within the preset's shadow extent cast. Main meshes receive shadows.

**Giants** (`art/giants.ts`, ported from `lm/trees.ts`). Cards are single-sided (the leaf material is two-sided), so
the LOD0 counts are a little under LANDMARKS' (within 10 %). Measured triangles (LOD 0 / 1 / 2): Mother Tree
7,281 / 1,775 / 312 (solid 2,751, leaf 4,530 at LOD0); Turnstile Tree 3,904 / 896 / 180; Sentinel 3,904 / 896 / 180.
The Mother Tree's pads are pulled in so the crown stays inside r 43 (top y 150.1); the Sentinel is the Turnstile
recipe with seed 61, scaled 1.15 across and 1.5 up, and its crown pads pulled in to 0.86 so the crown stays inside
r 30 (it measures 28.9 at LOD1; top 69.4 m over its ground; roots above ground inside r 12.2).

**Measured** (Medium, my shots in `/home/user/shots-p2/`): `grid` 239 draws, 669 k against P1's stub `grid` 240 draws,
693 k (the frames differ a little; the start district is still empty, so the delta is about 0); `landing`
198 draws, 646 k; `crown` 150 draws; `turnstile` (s 870) 123 draws. No errors in any shot. Atlases in the browser (software GL), first use: `amz-atlas` 31 ms, `amz-leafs` 3 ms, `amz-emit`
1 ms (caps 120 / 40 / 40).


## P3

- **Files.** `art/ruins.ts` (Sun Terrace and fig, jaguars, fire bowls, root fins), `art/falls.ts` (the rock frame),
  `art/flight.ts` (Leap and Lily dress, kicker dress, ring skins, closure lanterns); all `Part`s in 3.4's districts.
- **Positions come from P1's `checkProps`** (Leap blocks, poles and crowd discs, Lily poles, the Root Hop's roots) and
  from `Track` (fire bowls, kicker dress, closure), so the drawn dress and the checked dress are the same points.
- **The Leap's `look` lives in `PLANNED`** and `routes.ts` reads it into `wingGates[0]` (one line in P1's file), so
  there is one source of the numbers; `places.ts` is unchanged.
- **Triangles (LOD 0 / 1 / 2, measured by the test):** Sun Terrace + fig 3,680 / 1,236 / 220; each jaguar 596 / 262 /
  104; 32 fire bowls 5,504 / 3,072 / 0 (172 each with the corbel at LOD 0, 96 at LOD 1, none at LOD 2); 38 root fins
  2,546 / 1,330 / 0; the falls' frame 1,423 / 523 / 200; the Leap's dress 672; Lily's 728; kicker dress 720 (Hollow
  and Turnstile) + 96 (Causeway Step) + 120 (Root Hop); ring skins 208 each; closure lanterns 96. **Sprint total
  about 16.6 k at LOD 0, circuit 10.1 k**, over CITY.md's "about 12 k": the per-part counts it also asks for (bowls
  32 × 160, fins 40 × 70) already sum past 12 k. Only districts within 0.45 D show LOD 0, so a view never holds it all
  (the causeway's 5.5 k of bowls and the creek's fins are never at LOD 0 together).
- **Leaf cards are single-sided** in P2's Kit (the leaf material is double-sided), so the prototype's leaf counts
  are halved in the test's targets.
- **Jaguars:** LANDMARKS' 1.6 m-deep haunches reached 2.9 m from the centre; they are 1.25 m deep and 0.1 m further
  forward, and the tail's loop is a little tighter, so every vertex is inside r 2.5 (tested at all three LODs).
- **Fire bowls:** stations every 30 m from 2,600 (16 stations × 2 sides); the rim is `min(edge y, centre y) − 0.2`;
  the flame is a disc inside the bowl with the flame emit cell plus one glow quad; nothing rises above the rim.
- **Root fins** follow the ground along their length (every vertex is moved to the land's height), the tall end chosen
  by a hash. The Hollow's five butt flanges in `ROOT_FINS` are left to P4 (`flange: true`).
- **The falls' ledges follow the real face:** the face is a 60–70° slope (x 150: the 44 m contour at z −475, the 2.7 m
  one at z −455), not a wall at z −472, so each ledge's tread is placed on the terrain's contour at its height. P7's
  curtain at z −472 with a 2.7 m bow would sit inside that slope below about 30 m: **P7 should hang it on the face**
  (`faceZ()` in `art/falls.ts` gives the contour) or P1 should steepen the gorge head.
- **Streamers** are the leaf material's streamer cell (it sways), tinted in macaw chevron colours, and droop away from
  the road, so all of the Leap's dress (cloth included) stays ≥ 12.6 m from the glide line in plan (tested).
- **Ring skins** are the only P3 geometry over a flight zone's road: they are the rings. The engine doesn't draw rings
  yet, so the skin is what shows.
- **Lily jetty:** log piles every 6 m under the kicker band, broken boards 1.8 m under the road on both sides, ten
  4-triangle net floats per side.
- **Closure lanterns:** two 3 m poles just beyond the closure's reach, a lantern and a halo each (the `small` class).
- **Shots** (Medium, P2's look merged, no trees or spans yet; `/home/user/shots-p3/`, not in git): Leap lip 180 draws /
  611 k triangles; Causeway Step 198 / 576 k (the bowls' flames read as a dotted line down both edges); Turnstile
  bank 173 / 492 k; Hollow bank 188 / 509 k; Lily Lagoon at night 121 / 227 k. Whole frames, base included.


## P4

(nothing yet)


## P5

(nothing yet)


## P6

(nothing yet)


## P7

- **The falls hang on the slope.** P1's terrain under the lip is a 60–70° slope (44 m at z −474 down to the pool at
  about z −452), not a wall at z −472. Each curtain vertex takes the larger of LANDMARKS' free-fall bow and the face
  line plus 1.8 m (front) or 1.1 m (back) (`faceOut`, the same search as P3's `faceZ`), so the water clears P3's ledges.
  The top row stays on the lip. The spray's foot moves from (150, 3, −460), inside the slope, to z −448.5 at the face's foot.
- **Curtain triangles:** 1,056 in the strips (front and back) plus 60 in the curved lip, 1,116 in all ("about 1,000").
- **The ribbon is white water by vertex tint:** the material is white, and the vertex colours carry `#7a5a36` and
  `#e8dcc4`, so the river stays one draw. It ends 2 m (along the river) before the lip's middle, at z ≈ −474.
- **Tepuis: 960 triangles for both** (64 segments east, 32 west; 32 and 16 on Low = 480), plus the 2-triangle waterfall
  thread. Walls get gullies by a radial wobble. They have no reflection copy (they stand north, away from the river).
- **No soft-particle depth fade** (it needs a depth texture, a new render target): the spray and mist fade by their own
  shapes and by distance to the camera instead.
- **Critter sprites are drawn in the shader** (a glow dot, wings squeezed by the flap, a leaf, a bat), not from a 256²
  canvas atlas. One `Points` draw, premultiplied. The counts per preset are `LIFE_SIZES` (Medium: 600 fireflies,
  120 butterflies, 80 leaves, 150 motes, 30 bats, 120 foxfire = 1,100). Low has 150 fireflies, shown only at night.
- **Shafts:** 8 axis-billboarded cards (one card per shaft faces the camera round its own axis, so no crossed pairs).
  Their feet sit on the verges at `SHAFT_S`; each reaches up towards the sun 30–110 m.
- **Rain streaks:** in a 60 × 40 × 60 m box wrapped round the camera in the shader; length from the relative speed
  (×1.5/60 s, clamped 0.9–4 m), width growing with distance so they never drop below a pixel. The under-canopy drips
  (a 256² mask) are left out of Tier 1.
- **The weather's fog** is read back from the atmosphere's density (`weatherFog`), since extras get no weather key.
- Every effect is a fixed buffer filled once; `update()` writes uniforms only. Low builds no fx object at all.
- **Measured** (Medium, whole frame, the stub forest): `leap` 150 draws / 451 k, `grid` 246 / 672 k, `storm-stair`
  192 / 684 k. P7's own share: at most 8 draws (river 1, falls 2, mist 1, shafts 1, rain 1, critters 1, tepuis 1) and
  about 7 k triangles (3.6 k of them rain, only in rain events).


## P8

(nothing yet)
