// Lake Kagami's postcards, drawn in code under the event's sky: the run of vermilion gates up the
// shrine hill under the volcano (Thousand Gates), and the volcano mirrored in the still lake, with
// a pagoda on the shore and lanterns after dark (Mirror Lake).

import type { PostcardScene } from '../artTypes';

export function postcard(theme: string, s: PostcardScene) {
  const { g, W, H, horizon, night, haze: hz, water: seaTop, land, near, rgb, shade } = s;
  // the volcano on the horizon, its snowcap catching the light (a mirror image in still water)
  const volcano = (cx: number, w: number, h: number, mirror: number) => {
    const peak = (dir: number) => {
      const top = horizon - dir * h;
      g.beginPath();
      g.moveTo(cx - w, horizon);
      g.quadraticCurveTo(cx - w * 0.3, horizon - dir * h * 0.55, cx - w * 0.09, top);
      g.lineTo(cx + w * 0.09, top);
      g.quadraticCurveTo(cx + w * 0.3, horizon - dir * h * 0.55, cx + w, horizon);
      g.fill();
    };
    g.fillStyle = rgb(shade(hz, land, 0.55));
    peak(1);
    g.fillStyle = rgb(shade([244, 246, 250], hz, night ? 0.7 : 0.15));
    g.beginPath();
    g.moveTo(cx - w * 0.09, horizon - h); g.lineTo(cx + w * 0.09, horizon - h);
    g.lineTo(cx + w * 0.26, horizon - h * 0.66); g.lineTo(cx + w * 0.12, horizon - h * 0.72); g.lineTo(cx + w * 0.02, horizon - h * 0.62);
    g.lineTo(cx - w * 0.1, horizon - h * 0.74); g.lineTo(cx - w * 0.24, horizon - h * 0.67);
    g.fill();
    if (mirror > 0) {
      g.globalAlpha = mirror;
      g.fillStyle = rgb(shade(seaTop, land, 0.5));
      peak(-1);
      g.globalAlpha = 1;
    }
  };
  if (theme === 'shrine') {
    // the volcano over cedar hills, and a run of vermilion gates climbing the shrine hill
    volcano(W * 0.66, W * 0.3, H * 0.44, 0);
    g.fillStyle = rgb(land);
    g.beginPath(); g.moveTo(0, horizon + H * 0.04);
    for (let i = 0; i <= 16; i++) g.lineTo((W * i) / 16, horizon - H * (0.03 + 0.04 * Math.abs(Math.sin(i * 1.9))));
    g.lineTo(W, H); g.lineTo(0, H); g.fill();
    g.fillStyle = rgb(near);
    g.beginPath(); g.moveTo(0, H * 0.7); g.quadraticCurveTo(W * 0.3, H * 0.62, W * 0.55, H * 0.8); g.lineTo(W * 0.62, H); g.lineTo(0, H); g.fill();
    // cedars: tall narrow spires along the hill
    for (const [x, y, s] of [[0.03, 0.6, 1.2], [0.09, 0.56, 1], [0.48, 0.66, 1.1], [0.56, 0.7, 1.3], [0.86, 0.56, 0.8], [0.93, 0.58, 1]]) {
      g.beginPath(); g.moveTo(W * x, H * (y - 0.34 * s)); g.lineTo(W * (x + 0.024 * s), H * y); g.lineTo(W * (x - 0.024 * s), H * y); g.fill();
    }
    // the gates, largest nearest, up the slope to the right
    const red = night ? [150, 52, 40] : [214, 72, 44];
    const dark = shade(red, near, 0.45);
    for (let k = 0; k < 7; k++) {
      const t = k / 6;
      const x = W * (0.16 + 0.24 * t), base = H * (0.98 - 0.26 * t), h = H * (0.5 - 0.34 * t), w = h * 0.95;
      g.fillStyle = rgb(shade(red, hz, t * 0.45));
      g.fillRect(x - w * 0.36, base - h, w * 0.09, h); // the pillars
      g.fillRect(x + w * 0.27, base - h, w * 0.09, h);
      g.fillRect(x - w * 0.42, base - h * 0.8, w * 0.84, h * 0.06); // the tie beam
      g.fillStyle = rgb(shade(dark, hz, t * 0.45));
      g.beginPath(); // the top beam, its ends swept up
      g.moveTo(x - w * 0.56, base - h * 1.04); g.quadraticCurveTo(x, base - h * 0.93, x + w * 0.56, base - h * 1.04);
      g.lineTo(x + w * 0.5, base - h * 0.93); g.quadraticCurveTo(x, base - h * 0.86, x - w * 0.5, base - h * 0.93);
      g.fill();
    }
  } else if (theme === 'lake') {
    // the volcano mirrored in the still lake, low wooded shores, a pagoda on the near shore and
    // lanterns along the water after dark
    volcano(W * 0.5, W * 0.34, H * 0.42, 0.5);
    g.fillStyle = rgb(shade(hz, land, 0.8));
    g.beginPath(); g.moveTo(0, horizon + 2);
    g.quadraticCurveTo(W * 0.12, horizon - H * 0.07, W * 0.3, horizon - H * 0.01); g.lineTo(W * 0.3, horizon + 2); g.fill();
    g.beginPath(); g.moveTo(W * 0.7, horizon + 2);
    g.quadraticCurveTo(W * 0.86, horizon - H * 0.06, W, horizon - H * 0.03); g.lineTo(W, horizon + 2); g.fill();
    g.fillStyle = rgb(near);
    g.beginPath(); g.moveTo(0, H * 0.84); g.quadraticCurveTo(W * 0.14, H * 0.8, W * 0.26, H * 0.9); g.lineTo(W * 0.3, H); g.lineTo(0, H); g.fill();
    g.beginPath(); g.moveTo(W, H * 0.8); g.quadraticCurveTo(W * 0.86, H * 0.82, W * 0.78, H * 0.94); g.lineTo(W * 0.76, H); g.lineTo(W, H); g.fill();
    // a five-storey pagoda: stacked roofs, each a little narrower
    const px = W * 0.1, pb = H * 0.84;
    for (let k = 0; k < 5; k++) {
      const y = pb - H * (0.08 + k * 0.075), w = W * (0.05 - k * 0.006);
      g.fillRect(px - w * 0.45, y, w * 0.9, H * 0.075);
      g.beginPath(); g.moveTo(px - w, y + H * 0.012); g.quadraticCurveTo(px, y - H * 0.03, px + w, y + H * 0.012); g.lineTo(px, y - H * 0.01); g.fill();
    }
    g.fillRect(px - 1, pb - H * 0.5, 2, H * 0.08); // the spire
    if (night) {
      g.fillStyle = 'rgba(255,190,110,0.85)';
      for (let i = 0; i < 9; i++) {
        const x = W * (0.32 + i * 0.045), y = horizon + H * (0.035 + 0.004 * Math.sin(i * 2.1));
        g.beginPath(); g.arc(x, y, 1.6, 0, Math.PI * 2); g.fill();
        g.fillRect(x - 0.5, y + 3, 1, H * 0.05); // its streak on the water
      }
    }
  }
}
