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

- **Files.** `riverside.ts` (pure) holds every position: `BOATS`, `STANDS`, `crowdGroups(track)`, `allCaimans`/`caimans(track)`,
  `lilyPads`, `FLOCKS`, `lamps(track)`, `riverFixed`, `riverWants`. It measures clearance itself (check-world's brute force:
  `roadGap`, `glideGap`) because importing `sceneryLayout` from the kit makes an import cycle that breaks when an art module
  is loaded first.
- **Check entries.** Boats (`riverboat`, r 12.3, water), each stand as a chain of discs (`stand`, r depth/2 + 0.3; the lagoon
  platform's on water) and every caiman (`caiman` with its own radius 1.9 × scale; swimmers water, the falls pool's
  underGlide) go to check-world. `buildProps` draws only `DRAWN_PROPS` (canoe, driftwood, net-rack, ruin-block, stele,
  snag), merged into one solid mesh plus one leaf mesh (the nets): 2 draws.
- **Moves.** The start's east stilt stand sits at x 108.8, not 108, so its footprint keeps the placer's 4.5 m. Riverboat 1 is
  at (1,360, 405), not 412, so its plank gangway reaches the sand. Canoe and driftwood radii are 3.3 and 3.0 m (LANDMARKS'
  1.2 and 1.5 can't hold a 6.5 m dugout or a 4–6 m log; driftwood is 4–6 m, not 4–12).
- **Crowds** (104 figures, 11 groups, counts as 9.2; Low every other one): stand figures on the stands' terraces; road groups
  5.6–6 m past the corridor. The Leap's lip figures stand on P1's six `leap-crowd` discs. The Root Hop group stands at s 742–760
  (not 740) beside P1's root ends. Figures are 72-triangle boxes; one in five holds a banner (chevrons or stripes painted on a
  64 × 320 canvas; no text calls). The cheer uses the camera's distance (40–60 m) as the car's.
- **Caimans** (owner's brief: crocodiles below the bridges must read). 37 per route on the seven sandbars (Caiman Crossing 8:
  6 basking under the plank bridge plus 2 swimmers; the Caiman Steps pool under the Canopy Stair holds swimmers only, the road
  sweeps its sand). 285 / 115 triangles (spec 192 / 92), 3.1–4.1 m (spec 2.4–3.8): bigger and richer so they read from the
  deck — dark crossbanded back on pale sand, a saw-edged double scute ridge on the tail, raised yellow eye bumps, the head
  lifted in a basking gape over a pale mouth with teeth. Medium+ animate head (20 s) and tail; Low static, LOD1 body.
  Eyeshine is its own additive instanced draw, hidden by day (`atm.lights` > 0.05), with glints on Medium+. Swimmers lie at
  y −0.38: back and eyes out of the water.
- **Lilies:** 300 pads (Low 150), 21 triangles each with the V-notch, 25 flowers (12 triangles; none on Low) turning pink after
  18.9 h; every pad ≥ 8.6 m + its radius from the Lily glide line; one merged draw with drift in the shader.
- **Macaws:** 3 flocks (8, 6, 7) flying elliptical loops in the vertex shader (1 draw, not frustum-culled); Low the start's
  flock only. No scripted 4–6 s crossing (no race clock in an extra): the start flock's lap is 48 s.
- **Lamps:** 10 beach torches (sprint, left, 4.5 m past the corridor) and the boardwalk lanterns (circuit, both sides, 1.2 m
  past the edge on posts from the water, none within 12.6 m of the Lily glide line: 31 of the planned 40). The Lily gate's
  jetty is P3's gate dress (6.2); the lagoon platform has its own ladder, net rack, floats and two tied canoes.



## P6

(nothing yet)


## P7

(nothing yet)


## P8

(nothing yet)
