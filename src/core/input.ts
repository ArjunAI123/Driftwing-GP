// Keyboard, mouse and gamepad. Driving values are zeroed whenever a menu is open
// (lesson from the last prototype: keys must never drive the car while paused).

export type Action =
  | 'throttle' | 'brake' | 'left' | 'right' | 'handbrake' | 'wing'
  | 'camera' | 'respawn' | 'restart' | 'rewind' | 'pause' | 'photo' | 'hud';

export const ACTION_LABELS: Record<Action, string> = {
  throttle: 'Accelerate', brake: 'Brake / reverse', left: 'Steer left', right: 'Steer right',
  handbrake: 'Handbrake (drift)', wing: 'Driftwing', camera: 'Change camera', respawn: 'Respawn at checkpoint',
  restart: 'Restart event', rewind: 'Rewind (hold)', pause: 'Pause', photo: 'Photo mode', hud: 'Hide HUD',
};

export const DEFAULT_KEYS: Record<Action, string[]> = {
  throttle: ['KeyW', 'ArrowUp'],
  brake: ['KeyS', 'ArrowDown'],
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  handbrake: ['Space'],
  wing: ['ShiftLeft', 'KeyE'],
  camera: ['KeyC'],
  respawn: ['KeyR'],
  restart: ['Enter'],
  rewind: ['Backspace', 'KeyQ'],
  pause: ['Escape', 'KeyP'],
  photo: ['KeyF'],
  hud: ['KeyH'],
};

export interface DriveInput {
  throttle: number; // 0..1
  brake: number; // 0..1
  steer: number; // -1..1 (raw, left negative)
  handbrake: boolean;
  wing: boolean;
  analogSteer: boolean; // true when steer came from a stick
}

const PAD_DEADZONE = 0.12;

export class Input {
  keys: Record<Action, string[]> = structuredClone(DEFAULT_KEYS);
  private down = new Set<string>();
  private pressedQueue: Action[] = [];
  private padPrev: boolean[] = [];
  blocked = false;
  usingPad = false;
  /** Called with the raw code of the next key, for remapping. */
  captureNext: ((code: string) => void) | null = null;

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => this.onKey(e, true));
    target.addEventListener('keyup', (e) => this.onKey(e, false));
    target.addEventListener('blur', () => this.down.clear());
  }

  private onKey(e: KeyboardEvent, isDown: boolean) {
    if (isDown && this.captureNext) {
      e.preventDefault();
      const cb = this.captureNext;
      this.captureNext = null;
      cb(e.code);
      return;
    }
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;
    const code = e.code;
    const action = this.actionFor(code);
    // Keep the page from scrolling or the browser from navigating back.
    if (action && ['handbrake', 'rewind', 'throttle', 'brake', 'left', 'right'].includes(action)) e.preventDefault();
    if (isDown) {
      if (!this.down.has(code) && action) this.pressedQueue.push(action);
      this.down.add(code);
      this.usingPad = false;
    } else {
      this.down.delete(code);
    }
  }

  actionFor(code: string): Action | null {
    for (const a in this.keys) if (this.keys[a as Action].includes(code)) return a as Action;
    return null;
  }

  /** A raw key, whatever it is bound to (photo mode's camera keys). */
  isDown(code: string) {
    return this.down.has(code);
  }

  held(a: Action) {
    for (const c of this.keys[a]) if (this.down.has(c)) return true;
    return false;
  }

  /** Edge-triggered actions since the last call. */
  consume(): Action[] {
    this.pollPadEdges();
    const q = this.pressedQueue;
    this.pressedQueue = [];
    return q;
  }

  clearHeld() {
    this.down.clear();
  }

  gamepad(): Gamepad | null {
    return this.pad();
  }

  private pad(): Gamepad | null {
    if (!navigator.getGamepads) return null;
    for (const p of navigator.getGamepads()) if (p && p.connected) return p;
    return null;
  }

  private pollPadEdges() {
    const p = this.pad();
    if (!p) return;
    const map: [number, Action][] = [
      [3, 'camera'], [2, 'rewind'], [9, 'pause'], [8, 'restart'], [12, 'respawn'], [13, 'photo'],
    ];
    for (const [i, a] of map) {
      const b = !!p.buttons[i]?.pressed;
      if (b && !this.padPrev[i]) { this.pressedQueue.push(a); this.usingPad = true; }
      this.padPrev[i] = b;
    }
  }

  padRewindHeld() {
    return !!this.pad()?.buttons[2]?.pressed;
  }

  drive(): DriveInput {
    const out: DriveInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    if (this.blocked) return out;
    out.throttle = this.held('throttle') ? 1 : 0;
    out.brake = this.held('brake') ? 1 : 0;
    out.steer = (this.held('right') ? 1 : 0) - (this.held('left') ? 1 : 0);
    out.handbrake = this.held('handbrake');
    out.wing = this.held('wing');
    const p = this.pad();
    if (p) {
      const ax = p.axes[0] ?? 0;
      const rt = p.buttons[7]?.value ?? 0;
      const lt = p.buttons[6]?.value ?? 0;
      if (Math.abs(ax) > PAD_DEADZONE || rt > 0.05 || lt > 0.05 || p.buttons[0]?.pressed) this.usingPad = true;
      if (Math.abs(ax) > PAD_DEADZONE) {
        const s = (Math.abs(ax) - PAD_DEADZONE) / (1 - PAD_DEADZONE);
        out.steer = Math.sign(ax) * s * s * 0.6 + Math.sign(ax) * s * 0.4;
        out.analogSteer = true;
      }
      out.throttle = Math.max(out.throttle, rt);
      out.brake = Math.max(out.brake, lt);
      out.handbrake ||= !!p.buttons[0]?.pressed;
      out.wing ||= !!p.buttons[1]?.pressed || !!p.buttons[5]?.pressed;
    }
    return out;
  }
}
