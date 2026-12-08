// The career card's painting of a route's land (CITY.md 2.1): drawn in code, no lettering. Freeze
// stub: the island's low silhouette on the horizon (P7 paints the real one).

import type { PostcardScene } from '../../artTypes';

export function postcard(_theme: string, s: PostcardScene): void {
  const { g, W, horizon, haze, land, rgb, shade } = s;
  g.fillStyle = rgb(shade(haze, land, 0.6));
  g.beginPath();
  g.moveTo(W * 0.05, horizon);
  g.quadraticCurveTo(W * 0.3, horizon - s.H * 0.08, W * 0.55, horizon - s.H * 0.03);
  g.quadraticCurveTo(W * 0.75, horizon - s.H * 0.06, W * 0.95, horizon);
  g.closePath();
  g.fill();
}
