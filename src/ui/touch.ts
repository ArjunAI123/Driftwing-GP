// On-screen driving controls for phones and tablets: steer on the left thumb, pedals, drift,
// wing and nitro on the right, and a pause button. Shown only on touch screens (pointer: coarse),
// inside the HUD so they hide with it. Every button tracks its own pointers, so two thumbs work.

import type { Action, Input } from '../core/input';
import { el } from './dom';

type Hold = 'left' | 'right' | 'gas' | 'brake' | 'drift' | 'wing' | 'nitro';

export class TouchControls {
  root: HTMLDivElement;
  private buttons = new Map<Hold, HTMLButtonElement>();

  constructor(parent: HTMLElement, private input: Input) {
    const root = this.root = el('div', 'touch-ui');
    root.setAttribute('aria-hidden', 'true');
    const left = el('div', 'touch-pad touch-left');
    left.append(this.hold('left', '◀', 'touch-steer'), this.hold('right', '▶', 'touch-steer'));
    const right = el('div', 'touch-pad touch-right');
    const top = el('div', 'touch-row');
    top.append(this.hold('wing', 'WING', 'touch-small touch-wing'), this.hold('nitro', 'NITRO', 'touch-small touch-nitro'), this.hold('drift', 'DRIFT', 'touch-drift'));
    const low = el('div', 'touch-row');
    low.append(this.hold('brake', 'BRAKE', 'touch-small touch-brake'), this.hold('gas', 'GAS', 'touch-gas'));
    right.append(top, low);
    const corner = el('div', 'touch-corner');
    corner.append(this.tap('respawn', '↺', 'Respawn'), this.tap('camera', '◉', 'Camera'), this.tap('pause', 'II', 'Pause'));
    root.append(left, right, corner);
    parent.append(root);
    // a stray touch on the road shouldn't scroll or zoom the page
    root.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  private set(k: Hold, down: boolean) {
    if (k === 'nitro') this.input.touchNitro = down;
    else this.input.touch[k] = down;
    if (down) this.input.usingTouch = true;
  }

  private hold(k: Hold, label: string, cls: string) {
    const b = el('button', `touch-btn ${cls}`, label) as HTMLButtonElement;
    b.type = 'button';
    const ids = new Set<number>();
    const sync = () => { const d = ids.size > 0; b.classList.toggle('down', d); this.set(k, d); };
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      ids.add(e.pointerId);
      sync();
      try { b.setPointerCapture(e.pointerId); } catch { /* the pointer already ended: nothing to capture */ }
    });
    const up = (e: PointerEvent) => { ids.delete(e.pointerId); sync(); };
    b.addEventListener('pointerup', up);
    b.addEventListener('pointercancel', up);
    b.addEventListener('lostpointercapture', up);
    this.buttons.set(k, b);
    return b;
  }

  private tap(a: Action, label: string, name: string) {
    const b = el('button', 'touch-btn touch-tap', label) as HTMLButtonElement;
    b.type = 'button';
    b.title = name;
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); this.input.press(a); });
    return b;
  }

  /** Lights the nitro and wing buttons when they can be used. */
  update(nitroReady: boolean, nitroFiring: boolean, wingReady: boolean) {
    this.buttons.get('nitro')?.classList.toggle('ready', nitroReady);
    this.buttons.get('nitro')?.classList.toggle('firing', nitroFiring);
    this.buttons.get('wing')?.classList.toggle('ready', wingReady);
  }

  release() {
    this.input.releaseTouch();
    for (const b of this.buttons.values()) b.classList.remove('down');
  }
}
