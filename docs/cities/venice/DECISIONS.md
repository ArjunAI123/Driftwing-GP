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
