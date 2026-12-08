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
