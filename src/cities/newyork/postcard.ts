// New York's postcards (P5): the career cards' land. Stub: a plain dark city band until P5 lands.

import type { PostcardScene } from '../artTypes';

export function postcard(theme: string, s: PostcardScene) {
  const { g, W, H, horizon } = s;
  g.fillStyle = s.rgb(s.land);
  let x = 0;
  let k = theme === 'wharf' ? 3 : 7;
  while (x < W) {
    const w = 8 + ((k * 37) % 23);
    const h = 10 + ((k * 53) % 60);
    g.fillRect(x, horizon - h, w, h + 2);
    x += w + 1;
    k++;
  }
  g.fillStyle = s.rgb(s.near);
  g.fillRect(0, H * 0.82, W, H * 0.18);
}
