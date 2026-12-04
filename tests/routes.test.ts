import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, GLIDE } from '../src/world/track';
import { EVENTS } from '../src/game/events';

const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));

describe('wing gates', () => {
  it('every event is on a route with at least one wing gate', () => {
    for (const e of EVENTS) expect(tracks[e.route].gates.length, e.id).toBeGreaterThan(0);
  });

  for (const [id, t] of Object.entries(tracks)) {
    it(`${id}: each glide is a real shortcut, clear of the start line`, () => {
      for (const g of t.gates) {
        const road = t.forward(g.launch, g.land) * t.ds;
        // the road goes the long way round; the glide line is a sensible length
        expect(road, 'road around').toBeGreaterThan(g.span * 1.15);
        expect(g.span).toBeGreaterThan(120);
        expect(g.span).toBeLessThan(230);
        expect(g.apex).toBeLessThanOrEqual(GLIDE.maxApex);
        // the kicker sits on the road before the lip, and the grid never starts inside a shortcut
        expect(t.forward(g.kickFrom, g.launch)).toBeGreaterThan(0);
        expect(t.inShortcut(t.startIndex)).toBe(false);
        for (const c of t.checkpoints) expect(t.inShortcut(c)).toBe(false);
      }
    });
  }
});
