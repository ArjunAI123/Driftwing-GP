import { describe, it, expect } from 'vitest';
import { DIAMOND } from '../../src/cities/japan/events';
import { SUMMIT } from '../../src/cities/japan/land';
import { sunDirection } from '../../src/render/tod';
import { Track } from '../../src/world/track';
import { ROUTES } from '../../src/world/routes';
import { EVENT_BY_ID } from '../../src/game/events';

describe('Diamond Takane', () => {
  it('sets the sun on the summit, seen from the start line, at the deadline', () => {
    const t = new Track(ROUTES['japan-lake']());
    const i = t.startIndex;
    const d = [SUMMIT.x - t.x[i], SUMMIT.y - t.y[i], SUMMIT.z - t.z[i]];
    const sun = sunDirection(DIAMOND.hour, DIAMOND.yaw);
    const cos = (sun.x * d[0] + sun.y * d[1] + sun.z * d[2]) / Math.hypot(d[0], d[1], d[2]);
    expect((Math.acos(Math.min(1, cos)) * 180) / Math.PI).toBeLessThan(0.3);
    const e = EVENT_BY_ID['japan-diamond'];
    expect(e.sweep.to).toBe(DIAMOND.hour);
    expect(e.deadline).toBe(DIAMOND.hour);
    expect(e.sweep.sunYaw).toBe(DIAMOND.yaw);
  });
});
