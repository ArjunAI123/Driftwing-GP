// The title screen: logo, one big Drive button (focused, so Enter works too) and,
// after the first race, the rest of the menu.

import { el, button, LOGO_SVG } from './dom';

export interface TitleActions {
  drive: () => void;
  career?: () => void;
  garage?: () => void;
  settings?: () => void;
  credits?: () => void;
}

export class TitleScreen {
  root: HTMLDivElement;
  private driveBtn: HTMLButtonElement;
  private eventLine: HTMLDivElement;
  private menu: HTMLDivElement;

  constructor(parent: HTMLElement, actions: TitleActions) {
    const root = el('div', 'title-screen hidden');
    const top = el('div');
    const logo = el('div', 'title-logo', LOGO_SVG);
    const tag = el('div', 'title-tag');
    tag.textContent = 'Chase the sun along the Solmara Coast';
    top.append(logo, tag);
    const main = el('div', 'title-main');
    this.eventLine = el('div', 'title-event');
    this.driveBtn = button('Drive', 'btn primary btn-drive', actions.drive);
    this.menu = el('div', 'title-menu');
    const add = (label: string, fn?: () => void) => { if (fn) this.menu.append(button(label, 'btn', fn)); };
    add('Career', actions.career);
    add('Garage', actions.garage);
    add('Settings', actions.settings);
    add('Credits', actions.credits);
    main.append(this.eventLine, this.driveBtn, this.menu);
    const foot = el('div', 'title-foot');
    const keys = el('div', 'keys', [
      '<span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or arrows: drive</span>',
      '<span><kbd>Space</kbd> drift</span>',
      '<span><kbd>Shift</kbd> wing boost</span>',
      '<span><kbd>R</kbd> respawn</span>',
      '<span><kbd>Enter</kbd> restart</span>',
      '<span><kbd>C</kbd> camera</span>',
    ].join(''));
    const ver = el('div');
    ver.textContent = 'OpenGame Jam #1 · made for the browser';
    foot.append(keys, ver);
    root.append(top, main, foot);
    parent.append(root);
    this.root = root;
  }

  show(eventName: string, menus: boolean) {
    this.eventLine.innerHTML = `Next: <b>${eventName}</b>`;
    this.menu.classList.toggle('hidden', !menus);
    this.root.classList.remove('hidden');
    this.driveBtn.focus({ preventScroll: true });
  }

  hide() {
    this.root.classList.add('hidden');
  }

  get visible() {
    return !this.root.classList.contains('hidden');
  }
}
