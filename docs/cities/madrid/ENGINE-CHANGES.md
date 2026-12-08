# Madrid: changes outside `src/cities/madrid/`

- `tests/career.test.ts`: the season-size, next-event and weather-label tests now count only the coast and Japan
  (cities after Japan are listed in `TOUR_CITIES_LATER`), and `madrid-cup` joins `japan-cup` as a cup that opens with
  its golden-hour race (`OPENS_WITH_SHOWCASE`). Why: registering any new city breaks these fixed counts. The lead may
  prefer their own version; this is a separate commit that can be dropped.
- `tests/drift-zone.test.ts`: Madrid's routes join the list of routes allowed a drift zone (the Glorieta). Same reason.
