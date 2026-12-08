# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

(nothing yet)


## P2

(nothing yet)


## P3

(nothing yet)


## P4

Spans, deck and arches (`art/spans.ts`, `deck.ts`, `casings.ts`, `arches.ts`), ported from `lm/arch.ts`.
- **Parts.** One district part per dressed span (`keepLod1`), one per deck stretch, one casing part per route
  and district, the Hollow (`creek`, both routes) and the Lianas (`causeway`: their 3,120-3,440 m lie at
  x 988-1,076, inside its bounds). Brink Bridge's two anchor trees are their own part (`brink-anchors`,
  `plateau`), so the bridge's count compares with 8.1's (which never held the trees).
- **Frames.** Modules are built in a sample's frame: x to the road's right, y up, z backward along the road
  (the Track's right is (-tz, tx); a right-handed frame then runs z backward). The viaduct's modules are
  sheared with the grade so their tops follow the deck.
- **Triangles** (LOD 0 / 1, against 8.1; pinned within 10 % in the test): Caiman Crossing 1,184 / 264
  (1,110 / 282); trestle 1,178-1,290 3,848 / 1,256 (3,836 / 1,220); tree platforms 4,392 / 1,512 (4,152 /
  1,416); rope span 2,492 / 684 (2,560 / 728); trestle up the face 5,708 / 2,072 (5,480 / 1,936); Brink
  Bridge 1,052 / 276 (1,002 / 270); Onça viaduct 1,036 / 724 (1,020 / 708); boardwalk 3,832 / 976
  (3,700 / 900). 8.1's counts held a plank box per sample; that skin is now the deck overlay, so the
  stringers, cross-beams and rope steps were tuned to land on the same totals. The Hollow 1,761 / 351 / 160;
  the Lianas 392 / 136 each.
- **Deck overlay.** Columns split to about 2 m (4 m at LOD 1), every quad its own uv 0..1: the Kit clamps
  kept uv to the cell, and world uv would lay the boards along the world's axes, not across the road. Planks
  run across the road. Skipped over each ramp's plate (s - len - 2 … s + 3) and each wing gate's kicker
  (the Lily gate's lies on the boardwalk), so the kickers stay readable. About 4.5 k triangles on the
  boardwalk, 4.1 k on the causeway's stone deck at LOD 0.
- **The Hollow's axis is at y 8.4, not 8.** The circuit banks its road: its right edge reaches y 5.56 at
  616-620, which leaves 15.74 m under r 15 round y 8 (8.4 asks 16 m). Lifted 0.4 m: the circuit gets 16.1 m,
  the sprint 17.0 m at the edge; the posts' faces stay 14.6 m out (the sprint needs 11.75, the circuit 12.44).
  The inner shell's vertices sit out by 1/cos(half a segment), so its flat panels never dip inside r 15.
  The inner bracket fungi stand only low on the walls (11-14.5 m out), never over the asphalt.
- **Flanges** come from P1's `ROOT_FINS` (`flange: true`): their outer ends are P1's; their roots reach
  back to 16.2 m from the axis, into the shell's foot. The one `onShell` runs west from the mouth along the
  shell's top.
- **Crowns lean away from the road.** The platform trunks' and Brink anchors' crowns are pushed 4 m off the
  road, so nothing hangs over the open stretches.
- **Sway.** `amz-solid` has no sway, so the rope span's and Brink Bridge's ropes hang still (8.1's
  ±0.25 m sway would need a per-vertex sway weight in P2's solid material). The Lianas are leaf pieces: the
  Kit gives a piece one sway weight, so a liana sways 0.5 (its top stays near the branch) and its leaves
  0.45-0.75. **The tips don't part round the camera** (8.5's `uCam`): that needs a uniform in P2's leaf
  material; left for P8 / Tier 2.
- **Caiman Crossing's bents** stand on the first dry sample in from each end (never in the river).


## P5

(nothing yet)


## P6

(nothing yet)


## P7

(nothing yet)


## P8

(nothing yet)
