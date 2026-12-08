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
