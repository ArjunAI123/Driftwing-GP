# Sumaúma Falls: engine changes

Each engine change the city makes: the file, what was added, and why. A package edits only its own section.

## P1

None. P1 adds no engine change: the Amazon registers with one line in `src/cities/index.ts` and one in
`src/cities/art.ts` (each an import and the name added to the list). `ROUTE_EXTRAS.canopy.pillarGaps` is spread into
the sprint's RouteDef for E3b and is ignored by the engine until P4 types the field.


## P2

(nothing yet)


## P3

**E8, the gate `look`** (CITY.md 2.3, 6.3). Additive; no `look` means exactly the old camera.
- `src/world/track.ts`: a new `GateLook { yaw, from, to }` type; an optional `look?` on `WingGateDef`, copied into
  an optional `look?` on `WingGate` in `computeGates()` (only when the def has one).
- `src/game/camera.ts`: in `follow()`'s chase branch, when `car.glideGate?.look` is set, the chase target turns by
  `-look.yaw * w` (the rig's yaw grows to the left; `look.yaw` is + to the car's right). `w` comes from the new
  exported `gateLookWeight(gate, from, to, x, z)`: the car's progress `u` along start → target (a dot product over
  span², no allocation), a smoothstep in over the first 30 % of `from…to` and out over the last 30 %.
- Used by the sprint's `wingGates[0]` (the Leap: `{ yaw: -0.45, from: 0.05, to: 0.6 }`, read from `PLANNED` in
  `routes.ts`). Japan's gates and Lily Lagoon have none. Tests in `tests/cities/amazon.test.ts` (P3's block) fly a fake
  car along the Leap: the offset is 0 before glide 0.05, −0.45 over 0.3–0.43 (full weight from 0.215 to 0.435), back
  to 0 after; with no look the camera is identical frame by frame; `follow()` holds no `new` or spread.


## P4

(nothing yet)


## P5

(nothing yet)


## P6

(nothing yet)


## P7

None. The plateau river uses the engine's own `Water` on a ribbon shape; the tepuis copy `render/backdrop.ts`'s far-plane trick in the city's own shader.


## P8

(nothing yet)
