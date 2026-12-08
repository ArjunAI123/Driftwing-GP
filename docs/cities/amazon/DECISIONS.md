# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

(nothing yet)


## P2

(nothing yet)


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

(nothing yet)


## P8

(nothing yet)
