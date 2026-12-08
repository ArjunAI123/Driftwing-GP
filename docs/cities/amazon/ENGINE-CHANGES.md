# Sumaúma Falls: engine changes

Each engine change the city makes: the file, what was added, and why. A package edits only its own section.

## P1

(nothing yet)


## P2

(nothing yet)


## P3

(nothing yet)


## P4

**E3b, pillar gaps.**
- `src/world/track.ts`: a new optional `RouteDef.pillarGaps?: [number, number][]` (road metres; default
  none).
- `src/world/roadMesh.ts`: the bridge pillar loop skips a sample whose `i · ds` lies inside a gap (3 lines).
- Why: the sprint's rope span (1,385-1,450) and Brink Bridge (2,076-2,112) hang free instead of standing
  on concrete pillars (CITY.md 8.3). The sprint sets it through `ROUTE_EXTRAS.canopy`.
- No change for other cities: no other route sets the field. Japan's pillar count, measured before and
  after: japan-gates 2, japan-lake 4 (pinned in the P4 test block).


## P5

(nothing yet)


## P6

(nothing yet)


## P7

(nothing yet)


## P8

(nothing yet)
