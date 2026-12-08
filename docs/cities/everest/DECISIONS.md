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
- **`art.ts`** calls every package's `xxxExtras` first (the cave's first), then the look core's `buildAll(track, ctx)`
  last, as P4's API requires.
- **Test definitions (P1 block).** *Min separation* is the closest two samples more than 150 m apart along the road
  come in plan view (83.8 m on both routes; CITY.md's 47.6 m measured adjacent hairpin legs another way): pinned at
  45 m or more. *Min radius* is the centreline's (22.9 and 26.1 m). The carved cathedral floor at s 3480 is held
  within 0.3 m of the road's edge height (the floor carries on level from the banked road's edge) and within 1 m of
  the centreline. The points' hash is a 31-multiplier string hash of both routes' rounded points: -1754733831. Ring
  centres for the Moraine and Snout rings come from the base's `resolveRings` (within 0.5 m of `RINGS_EXPECTED`).
- **E5 detail.** The carve arrays store the extra width past the usual edge, so samples no zone reaches keep their
  heights bit for bit (the first version stored the edge itself as a float32 and moved Japan's ground by 1e-8 m).
- **M1 drive** (`?test&quality=medium&maxdt=0.5&autopilot=1`, muted headless Chromium, software GL, before the
  other packages' art merged): Base Camp Dawn: Drive to racing 15.3 s (14.9 s in a second run; Japan's Golden Gates
  14.5 s in the same harness), autopilot finished 2 laps P1 in 122.2 s, the Tarn Gate flown both laps, no respawns,
  no page errors. Windhorse Ascent: Drive to racing 18.9 s, finished P1 in 120.25 s, through the trench, the Sky
  Gate flown (lip s 3664), no respawns. The autopilot did not fly the Crevasse Gate this run (the wing was not full
  there), hence slower than the critic's 109.6 s; P7 re-times the targets.
- **M1 measure** (`plans/p1.json`, Medium): Base Camp Dawn grid 267 draws / 379 k triangles; Windhorse Ascent grid
  309 / 700 k; the Stairs from photo spot 10 108 / 336 k. The stub scenery's `art/scenery.ts` must give every
  geometry a bounding sphere (the engine reads it; a plain box without one stopped the world loading): P6 builds its
  kinds with `assemble` from `src/world/treeShapes.ts` or calls `computeBoundingSphere()`.
- **Why the autopilot skipped the Crevasse Gate (engine rule, not Everest's data).** In the base, a wing gate opens
  for the player only with a full meter (`Race.gateReason`: "Wing not charged"); the brief's "gates launch the wing
  for free" arrives with the gameplay branch, and ramps don't lift cars yet, so the Double Kicker adds no airtime
  charge. Headless sims (`Race` with the game's autopilot, `PILOT`, `useGates`): the meter is 0.95 at the Crevasse
  Gate (the Yak Bends are the only drift zone before it), so only the Sky Gate opens (finish 121.5 s). With
  `startWing: 0.15` the Crevasse Gate flies, but the glide empties the meter and the Stairs refill it to only 0.29 by
  the cave (the hairpins are taken at 46-63 km/h, too slow for much drift charge), so the Sky Gate, the signature,
  stays shut (121.9 s). So no data change: once gates launch the wing for free, both fly as the critic's runs did
  (109.6 s). The gate positions, spans, apexes and speeds are fine (the gate opens and the lip is reached at 51 m/s).
- **Loading time.** Node-side profile (Medium, terrain mesh and scatter at density 0.75): the sprint's terrain took
  1.94 s and its scatter 0.94 s (Japan's Thousand Gates: 1.71 and 0.72-0.89 s); `groundHeight` cost 11 us a sample
  north of the spur and 6 us on the Stairs' rib, against Japan's 2.4 us. The road spine's nearest-segment search now
  uses a 25 m cell list built on first use (exact), and the rib's road-weighted height and distance are baked into a
  4 m grid on first use (as the prototype suggested; the rock-step noise stays live): 3 us in both places. The sprint
  now builds its terrain in 1.53 s and its scatter in 0.64 s; the circuit 0.66 s and 0.36 s. The rest of the gap to
  the circuit is the sprint's length (twice the road, so twice the chunks and scatter cells).
- **Stairs shot** (`plans/p1.json`): photo spot 10 at 4 m over the ground, looking at the leg up to the second hairpin
  (s 2770), the race paused; the scene is lit at 17.5 h (the HUD clock shows the race's own hour).
- **Registry lines.** Each registry takes two lines (the import and the list entry); `everest` is appended at the end.

## P2

(No decisions recorded yet.)

## P3

(No decisions recorded yet.)

## P4

(No decisions recorded yet.)

## P5

P5a (camp: `kits/camp.ts`, `art/camp.ts`).
- **One layout, two readers.** `campLayout()` in `kits/camp.ts` (pure, made once) places every tent, barrel stack,
  yak, the puja mast, its stakes, the rails and the stands; `campFixed` (check-only kinds) and `campExtras` both read
  it. Positions don't depend on the route; only heights come from `track.terrainHeight`.
- **Tents:** 60 domes and 20 A-frames in 11 terraces of 4-10 along the contour (the camp rises to the north, so rows
  run east-west), doors downhill (south), yaw ±25°, all inside `CAMP_RECT`. Each stands on a levelled dry-stone
  platform (3.0 x 2.6 m, top 0.2 m over the highest ground under it) merged into the camp zone. The instanced tents
  are white and take their colour per instance (orange and yellow, 1 in 8 red, green or blue), so one mesh holds every
  colour; they glow in their own colour × lights at night, the skirt at half (8.6). Dome tents have no LOD1 (60 x 60
  triangles) so a camp view never draws both levels.
- **Barrels:** 8 stacks of 5 (four standing, one on top) at terrace ends: 40.
- **Yaks:** 36 in the pasture: 24, a caravan of 6 in a line (High), 6 more (Ultra); caps 12 / 24 / 30 / 36. They keep
  21.8 m from a fixed outline of the Yak Bends (both routes) instead of the built track. Coats are three tints of a
  brown body; the saddle rug, the head bob and the herder are left out (one instanced shape, no custom shader).
- **Puja mast:** (232, -1075), 14 m on a stone plinth and cairn, a gold finial, eight flag strings to stakes 22-26 m
  out, every stake east of x 218. Kind `puja-mast` is sacred and sits on the driver's right of both routes (tested).
  The altar and juniper burner, mess domes, black tent, corral and helipad are Tier 2.
- **Crowd stands:** base camp's rails are 2 x 30 m in 3 m bays at x 213.8 and 181.2 (16.3 m from the centreline, 4.9 m
  past the corridor) instead of LANDMARKS' x 218 / 177, so the camp-rails group (197.5, -1112) has them within 15 m
  (centre minus footprint radius). Banners are the `railBanner` cell (five colour panels; no lettering). Stands
  8 x 4 m two-tier: the circuit's two at (222, -958) and (173, -962), the Serac stand 4.6 m from its group, the Snout
  stand (10 x 4 m) 7 m from its group, facing the Snout Kicker's lip; each has a flag string on its back posts.
- **Budget:** shadows only on the camp zone, the dome tents and the yaks; A-frames and barrels cast none. A camp view
  on Medium: zone + shadow, domes + shadow, A-frames, barrels = 6 draws.
- **For P5b:** windhorse lamp posts at s 1016-1316 (x 211.7) fall within 4 m of the east rail's bays near z -1097 to
  -1127; with 8.5's skip rule about two posts there drop. The rails are the crowd's stand, so I kept them.
- **For P4:** the camp zone and instanced kits are built by `buildAll`; hiding them in the cave (`CAVE_VIEW`) is the
  core's job, as `campExtras` returns no extras of its own.

## P5b

(No decisions recorded yet.)

## P6

(No decisions recorded yet.)

## P7

(No decisions recorded yet.)

