// Rome's own checks: each package's CHECKS record (src/cities/rome/verify/pN.ts) runs here as one
// `it` per check. Canvases are stubbed so the art modules paint without a browser.
import { describe, it, expect, vi } from 'vitest';

const paint = new Proxy({}, {
  get: (_t, k) => (k === 'getImageData' ? () => ({ data: new Uint8ClampedArray(4) }) : k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern' ? () => ({ addColorStop() {} }) : k === 'measureText' ? () => ({ width: 0 }) : () => {}),
  set: () => true,
});
vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });

const PACKAGES = {
  p1: () => import('../../src/cities/rome/verify/p1'),
  p2: () => import('../../src/cities/rome/verify/p2'),
  p3: () => import('../../src/cities/rome/verify/p3'),
  p4: () => import('../../src/cities/rome/verify/p4'),
  p5: () => import('../../src/cities/rome/verify/p5'),
  p6: () => import('../../src/cities/rome/verify/p6'),
  p7: () => import('../../src/cities/rome/verify/p7'),
  p8: () => import('../../src/cities/rome/verify/p8'),
};

for (const [name, load] of Object.entries(PACKAGES)) {
  describe(`Rome ${name}`, async () => {
    const { CHECKS } = await load();
    const entries = Object.entries(CHECKS);
    if (!entries.length) it.todo(`${name} has no checks yet`);
    for (const [check, run] of entries) {
      it(check, async () => {
        expect(await run()).toEqual([]);
      }, 60000);
    }
  });
}
