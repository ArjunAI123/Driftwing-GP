# Decisions, P4 nature (trees and ponds)

- **East-bank poplars at x −1,435**, not ATMOSPHERE's −1,452: that line lies inside the canal's walls (−1,494 to
  −1,446). At −1,435 the row also stays inside one column of the scatter's 160 m near cells (x −1,440 to −1,280).
- **Jardines de la Cuesta split by place, not at random:** stone pines west of x −1,200 (the lower slopes), cypresses
  east of it (the upper terraces). A random 65/35 mix put both kinds in every cell and cost about 9 calls at the
  Cuesta (35 max on Medium); the split brings the share to about 74/26 and the sweep to 26 at p95, 30 max.
- **Paseo avenue windows are ATMOSPHERE's + 150 m** (s 710–840 and 1,300–1,990): the frozen Paseo starts 150 m
  further north than the prototype's.
- **Rows without E11** are loose lines: avenue planes take every cell 18.1–20.1 m from the centre line in the
  windows (p 1, not CITY's 0.8: with 6.5 m cells and a 2 m band, 0.8 left one tree per 30 m); bank poplars and beach
  pines take p = cell / (window × spacing), one tree per 11 or 12 m on average, and a 14 m window in the far band so
  every row of 14 m cells catches one.
- **Belt and Plaza de España rates tuned to the scatter's grid:** the Alameda belts are 30 m strips that the 14 m grid
  samples about 10 % short, so 180 m² per tree, not 200; the Plaza de España garden keeps 45 trees on what the
  monument's 22 m clearing leaves (175 m² per tree).
- **No trees** within 14 m of either route, in ATMOSPHERE 3.2's no-tree areas, in the city blocks (`plaza` biome) and
  on any landmark over 3 m tall (its `LM` radius plus the tree's).
- **Counts are tested as the scatter's expectation** (each cell's chance summed over the world's grid, with the
  engine's clearance to both routes), not as one random draw: deterministic and within 10 % of ATMOSPHERE 3.2.
- **Ponds** are the engine's `Water` on the union of each pond's ellipses grown 3 % (rays from the middle), so the
  banks hide the edge.
