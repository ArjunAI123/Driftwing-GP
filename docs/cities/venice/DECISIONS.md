# Venice: build decisions

Every place the build departs from `CITY.md`, and why. Newest last.

## Process
- **Ten agents, not eight packages.** The owner asked for ten agents per city, so P3 is split into P3a (the
  San Marco group) and P3b (the Punta and across the water, `art/landmarks/punta.ts`), and P4 into P4a
  (secondary buildings and the Porta di Terra cable) and P4b (fabric, campanili, skyline: `fabricLayout.ts`,
  `art/cityscape/fabric.ts`). The two module indexes call the other half through one function each.
- **P8's timing, measuring and docs are done by the city lead** after every package has merged; the P8 agent
  builds the race-day pieces, data, postcard and tests.
- **The Ponte di Legno is built at z 40** (L6 left to the lead at M2, as instructed).
- **C1 and C2 are not available:** the Volo is built with their fallbacks (no `landLat`, no `share`).

## P2, the look core
1. `uRM[72]` is a vec4 table (tile width, tile height, roughness, metalness), read with `uCell` in the vertex
   shader to stay inside fragment uniform limits.
2. Windows light where hash < `litShare` (which already rises with `lights`); brightness × `lights`.
3. The 10 % hysteresis is a ±5 % band round each LOD switch distance.
4. Flood `y0`/`y1` are relative to the instance's origin.
5. A piece without LOD1 is LOD0-only. The skyline uses `lods[2]`, else `lods[1]`, else `lods[0]`, and draws
   nothing nearer than 0.9 × the scenery distance.
6. Tinted atlas areas are painted light so the tint gives the hue.
7. The merged batch packs `aCell` and `aFlood` into one u8 pair `aCellFlood`; `ctx.material` is a variant that
   reads `toGeometry`'s float `aCell`, for modules' own movers.
8. `fogShare` is fixed at 1, so the skyline haze is 0.5 × the total density until R3 lands.
9. `Kit.add` takes an optional per-part tint; `fitUv()` added for picture cells; an unknown cell id throws.
10. The shadow layer is copied as `SHADOW_LAYER = 7` (importing it would loop through the art registry); a test
    keeps the two equal.
- Measured: 30.9 bytes per merged vertex with indices. The 2048² atlas paints in about 640 ms in Node (budget
  150 ms): a worker or a cache is the fix if load time is tight.
