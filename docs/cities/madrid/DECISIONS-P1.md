# P1 decisions

- **Alameda pavilion** moved to (520, −128) on the lake's north shore: LANDMARKS' park centre (620, −85) lies inside the
  lake's east lobe (x 545–625). The colonnade sits on the east shore at (650, −80).
- **Gate radio line:** `tests/radio.test.ts` on this branch knows no `gateAhead` or `rampAhead` key, and the game fires
  `wingFull` only while a gate is still ahead, so the gate's line is `wingFull_madrid-paseo` / `wingFull_madrid-anillo`.
  The `gateAhead_*` and `rampAhead_madrid-anillo` groups wait in `RADIO_LATER` (radio.ts) until the radio knows those keys.
- **Weather dust:** `WeatherKey` has no `dust` (E4), so the keys drop it; the values wait in `DUST` (sky.ts). Calima uses
  fog 0.3 at both keys.
- **Ground levels** of the Plaza del Cine, Torre de la Plaza, Arcos and the Alameda in `LM` are the land's height there,
  rounded; the design gives none.
- **Placeholder medal targets** (P5 re-times): Hora Dorada 97 s, Tormenta 101 s, Noche 216 s, Calima the coast drift
  targets, Último Sol `[1.25, 1.125, 1.04, 0.97] × 100 s`.
- **Cup unlock 0** until the lead sets the tour's order.
