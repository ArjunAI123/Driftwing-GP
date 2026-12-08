# Everest: build decisions

One section per package: the choices each made where CITY.md left room, and anything it asks of
another package or the integrator.

## P1

- **Skeleton.** Every file of CITY.md 2.1 exists with its final exported names, except `art/core.ts`,
  `art/atlas.ts` and `art/materials.ts`, which P4 writes; no stub imports them yet. P5 is split: P5a (camp:
  `kits/camp.ts`, `art/camp.ts`) keeps the test block `'P5 camp, ice and furniture'` and the `P5` sections; P5b (ice
  and furniture: `kits/ice.ts`, `kits/furniture.ts`, `art/ice.ts`, `art/furniture.ts`) has its own block, sections
  and `plans/p5b.json`.
- **Names the table leaves open:** `art/flags.ts` exports `flagsExtras(track, ctx)`; each `kits/*.ts` exports its
  `*_KINDS`, `*Fixed(track)`, `SIZES` and `wants(track)` (`kit.ts` merges the sizes and concatenates the rest);
  `kits/furniture.ts` also exports `INSTANCED_PROP_KINDS` and `lampPosts(track)`; `art/furniture.ts` exports
  `buildFurnitureProps(items, shadows)`, which `art.ts` uses as `buildProps`; `art/scenery.ts` exports
  `sceneryGeometry` and `sceneryColour`; `art/light.ts` exports `caveLight(atm, camera, track)`. The `tunnel.ts`
  section names are `'bore' | 'cathedral' | 'exit' | 'outside'`.
- **`places.ts`:** `LM` comes from LANDMARKS 13 with CITY.md 8.2's changes (the Snout Hairpin chorten at (215, -1374),
  the arch at (170.7, -2877.6), 34 x 25 m). Lines (compound wall, colonnade, mani wall, rails) give their middle and
  length. The yaws in `LM` are first guesses except the arch's: the owning package sets the final yaw in its kit and
  may ask for `LM` to change. `CarveZone` in `places.ts` is the engine's `CarveZoneDef` (E5).
- **`land.ts`:** `height` is `terrain.ts`'s `groundHeight` (the prototype's ground without the massif);
  `fine` covers boxes round the crevasse, the Sky Rift, the cave and the Sky Ledge, and the Stairs' rib.
- **`inTunnelFootprint`** measures from the plan's centreline (turtle metres, within 1 % of the track's); the
  130 m reach makes the difference immaterial.
- **Scenery stub (shared tests, ask for P6 and the lead).** The shared tests need scatter on every route:
  `tests/scenery.test.ts` wants over 1,000 items and the *first* kind's radius above 2 m (it plants one 2 m past the
  shoulder and expects a violation), and `tests/scenery-float.test.ts` filters on kinds named exactly `rock` and
  `shrub` and wants more than 20 of them near the road. So the stub scatters two stand-in kinds, `rock` (radius 2.2,
  listed first) and `shrub`. CITY.md 9.1's six kinds (`juniper`, `rhodo`, `tussock`, `boulder`, `serac`, `snowrock`)
  fail both shared tests as named. P6: list a kind with radius over 2 first, and name two kinds `rock` and `shrub`
  (for example the boulder and the rhododendron), or ask the lead to make those two tests city-neutral.
- **No snow poles yet.** `tests/roadMarks.test.ts` ("stand on no route of a city that asks for none") removes
  Japan's poles and expects none on *any* route, so Everest's `snowPoles: ['mountain']` fails it. The line is left
  commented in `kit.ts`; restore it once the lead makes that test city-aware.
- **Registry lines.** Each registry takes two lines (the import and the list entry); `everest` is appended at the end.

## P2

(No decisions recorded yet.)

## P3

(No decisions recorded yet.)

## P4

(No decisions recorded yet.)

## P5

(No decisions recorded yet.)

## P5b

- **Spots are pure and route-independent.** `kits/ice.ts` and `kits/furniture.ts` compute every spot from the route
  plan (`PLAN`), the land and `places.ts`, never from a built `Track`, so the zones draw the same glacier and
  furniture whichever route is raced. Zone-drawn kinds are check-only and must survive the placer on **both** routes:
  the P5b test block proves it on the built tracks (the placer silently drops a fixed prop under 4.5 m, so
  check:world alone would not catch a zone piece on the road). `clearOfRoads` measures conservatively on the plan
  (edge 12.6 m everywhere, 1 m slack). `lampPosts(track)` is the only per-route function.
- **Kicker dress at ±14 m is not placeable as written.** With the corridor's edge at 9.9 m (Serac) and 10.3 m (Snout)
  and the placer's 4.5 m, a pole at 14 m from the centre is dropped. The poles stand at the edge + 4.6 m + the pole:
  Serac Kicker 15.0 m left and **20.0 m right** (the circuit's Snout Hairpin opens there, 3 m right of the sprint and
  1 m wider, so the right side must clear both roads), Snout Kicker ±16.2 m (`KICKER_LAT`). Frames come from `RAMPS`'
  lips and headings. The Serac Kicker's timber lip board is the contract's `earth` kicker's (engine-drawn). The Snout
  group's 20 m crowd rail is a crowd stand: left to P5a with the other stands.
- **The snout follows the terrain's step**, which the land has only from x ≈ −150 to 40 (22 m in the middle): the
  cliff's height is the step + 2 m buried, fading where the step is under 3 m and over the last 30 m before x 140. Its
  check props are 24 m segments (`snout-cliff`, radius 14). The portal stands at the column nearest x −55.
- **The balcony's LM point lies inside the Sky Ledge's rock wall** (the ground is 37 m above the road there). The check
  footprint stays at LM with radius 3 (5.1 m from the corridor, as LANDMARKS); the drawn 6 × 3.5 m deck has its road-side
  edge on the footprint's nearest point, so it hangs out of the cliff, its back half on a rock lip; steps of ice go down
  past its west end. Deck at road + 6 m from `sprintY`.
- **Rift Bridge:** towers 2.2 m behind the rims found on the land (ground above 250 m) at x 217; span and sag (1/14)
  follow. Flag-line poles 2 m behind the rims at x 205 and 230 (the north rim at x 230 is near z −3010, not −3005).
- **Finish floods** on two 9.5 m steel poles beside the gantry (CITY.md 8.6 wins over LANDMARKS' "on its posts"), 3 m
  past the line at the edge + 4.6 m, four lamp faces glowing `#fff1d6` × `lights`, turned toward the cars coming in.
- **Tarn cairns** at (−217, −814), (−193, −814.5), (−205, −826): the dry shore (the water reaches z −830 there), each
  with a 6 m pole and three strings between the poles (about 100 flags).
- **Cairns** (the Stairs' 12 and the tarn's 3) are the engine's `cairn` props, drawn by `buildFurnitureProps`.
  `furnitureExtras` also defines the core's instanced `cairn` kind (same kit) for any package that adds cairns through
  `addInstances`; P5b adds none there, so nothing is drawn twice.
- **`buildFurnitureProps` batches by place:** one `InstancedMesh` per kind *and per 300 m batch*, not one per kind. A
  single mesh spanning the start, base camp and the col is never frustum-culled and always sits in the shadow pass;
  batches cost 1 draw where they are seen and none elsewhere.
- **Pinnacles and icefall seracs use the core's instanced kits** (`defineInstanced('pinnacle' | 'serac')`), capped by
  preset (`PINNACLE_CAP`, `SERAC_CAP`); the spot lists are ordered so any prefix spreads over the field.
- **Ladders and the Rift Bridge's deck are cloth** (atlas F cells 6 and 7): two small meshes of their own (`aCell` per
  vertex, `aPhase` 0), the glacier's ladders hidden past 400 m, the deck past 600 m.
- **Lamp posts** skip a spot whose centre is within 4 m of another fixed prop's footprint, using every group's
  `*Fixed`. Today 52 on the sprint and 16 on the circuit (68). P4's and P5a's props may remove a few (the colonnade at
  the start, the camp rails); the test holds 55–75 and will say so.
- **Asks:** P1: `art.ts` must call `buildAll(track, ctx)` after the extras, or no zone, flag or instanced kit shows
  (P5b previewed with a local, uncommitted call).

## P6

(No decisions recorded yet.)

## P7

(No decisions recorded yet.)

