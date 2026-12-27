import { el, isVisible } from './dom';
import type { Hud, HudPlace } from './types';

/** No more permanent displays than this, the frame's own key strip included. A new one replaces an old one. */
export const HUD_LIMIT = 7;

const PLACES: HudPlace[] = ['top-left', 'top', 'top-right', 'bottom-left', 'bottom', 'bottom-right'];

export interface HudCount { count: number; names: string[]; unmarked: number; limit: number }

export class HudLayer implements Hud {
  readonly layer: HTMLElement;
  private anchors = new Map<HudPlace, HTMLElement>();

  constructor() {
    this.layer = el('div', { class: 'hud' });
    for (const place of PLACES) {
      const anchor = el('div', { class: `hud-anchor hud-${place}` });
      this.anchors.set(place, anchor);
      this.layer.append(anchor);
    }
  }

  add(name: string, options: { place: HudPlace; explain: string }): HTMLElement {
    this.remove(name);
    const node = el('div', { class: 'hud-item', attrs: { 'data-hud': '', 'data-name': name, 'data-explain': options.explain } });
    this.anchors.get(options.place)?.append(node);
    return node;
  }

  remove(name: string): void {
    for (const node of this.layer.querySelectorAll('[data-hud]')) if (node.getAttribute('data-name') === name) node.remove();
  }

  clear(): void { for (const anchor of this.anchors.values()) anchor.replaceChildren(); }

  count(): HudCount {
    const marked = [...this.layer.querySelectorAll('[data-hud]')].filter(isVisible);
    let unmarked = 0;
    for (const anchor of this.anchors.values()) for (const child of anchor.children) if (!child.hasAttribute('data-hud') && isVisible(child)) unmarked++;
    return { count: marked.length + unmarked, names: marked.map(node => node.getAttribute('data-name') ?? '?'), unmarked, limit: HUD_LIMIT };
  }
}
