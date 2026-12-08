# New York: engine changes

Additive only; every default leaves other cities exactly as they were.

| File | Added | Why |
|---|---|---|
| `src/world/track.ts` | `RouteDef.dressedSpans?: { from, to, dress }[]` (type only) | E10: names the bridge stretches whose supports the city draws itself. |
| `src/world/roadMesh.ts` | the pillar loop skips bridge samples inside a `dressedSpans` entry (wraps on a closed route) | E10: no box pillars in the river under the Granite Bridge or in the canal under the bascule. A route without the field builds exactly as before (test in `tests/cities/newyork.test.ts`). |

E1 (`WingGateDef.minApex`) was already on the base (d47fd47); New York only uses it (the Lumen Leap, 11.5 m).
