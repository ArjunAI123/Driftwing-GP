# Engine budget: notes

What the shared engine costs per frame before any city art, what was cut, and how it was measured.

## How it was measured

- `npm run build`, then `node scripts/frame-breakdown.mjs --plan docs/engine-budget/plan-japan.json --dist dist --out <dir>`.
- The tool counts exactly one frame (the main view, the sun's shadow map and the post effects) and
  splits it by pass and by part of the scene. Its totals match `measure.mjs`.
- Muted headless Chromium with software GL (SwiftShader), 1280×720.
- Grid shots pause the race 4 frames after the start (all six cars in view). Mid-race shots put the
  player at 1500 m.

## Before (base 38a8bf8, Japan, "Golden Gates")

| Shot | Calls | Triangles | Cars (calls / tris) | Not cars (calls / tris) |
|---|---|---|---|---|
| Medium, grid | 353 | 992k | 180 / 148k | 173 / 844k |
| Medium, mid-race | 173 | 759k | 30 / 25k | 143 / 734k |
| Low, title | 175 | 485k | 97 / 89k | 78 / 396k |
| Medium, title | 207 | 618k | 97 / 89k | 110 / 530k |
| High, title | 374 | 1.35M | 134 / 119k | 240 / 1.23M |

Medium, grid, the parts that aren't cars:

| Part | Main view | Shadow map |
|---|---|---|
| Trees, shrubs, rocks | 97 calls / 363k | 4 / 49k |
| Terrain | 23 / 215k | 0 |
| Post effects | 21 / 0 | — |
| Road, barriers, gates | 11 / 79k | 5 / 42k |
| City props (houses) | 5 / 62k | 1 / 26k |
| Sky, far mountain, water | 3 / 7k | 0 |

Medium, mid-race: trees 53 / 209k, terrain 30 / 298k, road 15 / 82k (+ 5 / 42k in the shadow map).

On High, the ambient-occlusion pass draws the scene a second time, so the main view counts double.

The shadow map was already lean apart from the cars: at the grid, 60 of its 70 calls are cars.
