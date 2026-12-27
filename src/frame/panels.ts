// The frame's panels, each built from plain data and callbacks.
import { button, el, isVisible } from './dom';
import type { Settings, Tweaks } from './prefs';
import type { SlotInfo } from './save';
import { T } from './texts';
import { HEIGHT, WIDTH, type Label, type Point } from './types';

const clamp = (value: number, min: number, max: number): number => Math.max(min, Math.min(max, value));

/** Puts the hint next to a spot, or at the bottom centre when there is none. */
export function placeHint(hint: HTMLElement, point: Point | null, gap: number): void {
  if (!point) {
    hint.dataset.side = 'free';
    hint.style.left = `${WIDTH / 2}px`;
    hint.style.top = '100px';
    return;
  }
  const below = point.y < 380;
  const x = clamp(point.x, 330, WIDTH - 330);
  hint.dataset.side = below ? 'below' : 'above';
  hint.style.left = `${x}px`;
  hint.style.top = `${below ? point.y + gap + 14 : point.y - gap - 14}px`;
  hint.style.setProperty('--arrow', `${clamp(point.x - x, -290, 290)}px`);
}

export function buildSaves(infos: SlotInfo[], mode: 'load' | 'save', choose: (info: SlotInfo) => void): HTMLElement {
  const rows = infos.map(info => {
    const name = info.slot === 'auto' ? T.saves.auto : T.saves.slot(info.slot);
    const detail = info.kind === 'save'
      ? `${T.saves.minutes(Math.floor(info.blob.playSeconds / 60))} · ${new Date(info.blob.savedAt).toLocaleString(T.locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}`
      : '';
    const summary = el('span', { class: 'slot-summary', text: info.kind === 'save' ? info.blob.summary : info.kind === 'old' ? T.saves.old : T.saves.empty });
    const row = el('button', { class: `slot slot-${info.kind}`, attrs: { type: 'button', 'data-action': `slot-${info.slot}` } }, [
      el('span', { class: 'slot-name', text: name }), summary, el('span', { class: 'slot-detail', text: detail }),
    ]);
    row.disabled = mode === 'load' && info.kind !== 'save';
    let asked = false;
    row.addEventListener('click', () => {
      if (mode === 'save' && info.kind !== 'empty' && !asked) { asked = true; summary.textContent = T.saves.overwrite; row.classList.add('slot-ask'); return; }
      choose(info);
    });
    return row;
  });
  return el('div', { class: 'slots' }, rows);
}

export function buildSettings(options: {
  settings: Settings; localNotes: number; change(): void; fullscreen(): void; wipe(): void; downloadNotes(): void;
}): HTMLElement {
  const { settings } = options;
  const volume = el('input', { attrs: { type: 'range', min: '0', max: '100', step: '5', value: String(Math.round(settings.volume * 100)), 'aria-label': T.settings.volume } });
  volume.addEventListener('change', () => { settings.volume = Number(volume.value) / 100; options.change(); });
  const hints = button('', () => { settings.hints = !settings.hints; label(); options.change(); }, { name: 'hints' });
  const label = (): void => { hints.textContent = settings.hints ? T.settings.on : T.settings.off; };
  label();
  let asked = false;
  const wipe = button(T.settings.wipe, () => {
    if (!asked) { asked = true; wipe.textContent = T.settings.wipeAsk; return; }
    options.wipe();
  }, { class: 'btn btn-quiet', name: 'wipe' });
  return el('div', { class: 'settings' }, [
    el('label', { class: 'setting' }, [el('span', { text: T.settings.volume }), volume]),
    el('div', { class: 'setting' }, [el('span', { text: T.settings.hints }), hints]),
    el('div', { class: 'setting' }, [el('span', { text: T.settings.fullscreen }), button('F', options.fullscreen, { name: 'fullscreen' })]),
    el('div', { class: 'setting setting-foot' }, [wipe, options.localNotes > 0 && button(T.settings.notes(options.localNotes), options.downloadNotes, { class: 'btn btn-quiet', name: 'notes' })]),
  ]);
}

export function buildNote(submit: (text: string) => void, cancel: () => void): HTMLElement {
  const input = el('textarea', { attrs: { rows: '3', maxlength: '600', placeholder: T.note.placeholder, autofocus: '' } });
  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); submit(input.value); }
  });
  return el('div', { class: 'panel note' }, [
    el('h2', { text: T.note.title }),
    el('p', { class: 'lead', text: T.note.lead }),
    input,
    el('nav', { class: 'menu menu-row' }, [button(T.note.send, () => submit(input.value), { class: 'btn btn-main', name: 'note-send' }), button(T.note.cancel, cancel, { name: 'note-cancel' })]),
  ]);
}

export function buildTweaks(tweaks: Tweaks, changed: (id: string, value: number) => void, rebuild: () => void): HTMLElement {
  const rows = tweaks.defs.map(def => {
    const value = el('span', { class: 'tweak-value', text: String(tweaks.get(def.id)) });
    const input = el('input', { attrs: { type: 'range', min: String(def.min), max: String(def.max), step: String(def.step), value: String(tweaks.get(def.id)), 'aria-label': def.label } });
    input.addEventListener('input', () => { tweaks.set(def.id, Number(input.value)); value.textContent = input.value; });
    input.addEventListener('change', () => changed(def.id, Number(input.value)));
    return el('label', { class: 'tweak' }, [el('span', { class: 'tweak-label', text: def.label }), value, input]);
  });
  return el('div', { class: 'tweaks' }, [
    el('h3', { text: T.tweaks.title }),
    ...(rows.length ? rows : [el('p', { text: T.tweaks.none })]),
    rows.length > 0 && button(T.tweaks.reset, () => { tweaks.reset(); for (const def of tweaks.defs) changed(def.id, def.value); rebuild(); }, { class: 'btn btn-quiet', name: 'tweaks-reset' }),
    el('p', { class: 'tweaks-foot', text: T.tweaks.close }),
  ]);
}

/** The "what is what" view: a name and one sentence for every display and for the things on the stage. */
export function buildExplain(root: HTMLElement, labels: Label[], toLogical: (clientPoint: Point) => Point): HTMLElement {
  const layer = el('div', { class: 'explain' }, [el('div', { class: 'explain-head' }, [el('strong', { text: T.explain.title }), el('span', { text: T.explain.close })])]);
  const tag = (name: string, text: string | undefined, x: number, y: number, above: boolean): HTMLElement => {
    const node = el('div', { class: `tag ${above ? 'tag-above' : ''}` }, [el('strong', { text: name }), text ? el('span', { text }) : null]);
    node.style.left = `${clamp(x, 12, WIDTH - 432)}px`;
    node.style.top = `${clamp(y, 70, HEIGHT - 12)}px`;
    return node;
  };
  for (const node of root.querySelectorAll('[data-name][data-explain]')) {
    if (!isVisible(node)) continue;
    const rect = node.getBoundingClientRect();
    const a = toLogical({ x: rect.left, y: rect.top }), b = toLogical({ x: rect.right, y: rect.bottom });
    const outline = el('div', { class: 'outline' });
    Object.assign(outline.style, { left: `${a.x - 6}px`, top: `${a.y - 6}px`, width: `${b.x - a.x + 12}px`, height: `${b.y - a.y + 12}px` });
    // Displays at the bottom get their tag beside them, so it does not cover what stands above.
    const bottom = a.y > HEIGHT * 0.75, left = a.x < WIDTH / 2;
    const x = !bottom ? a.x - 6 : left ? b.x + 20 : a.x - 20 - 420;
    layer.append(outline, tag(node.getAttribute('data-name') ?? '', node.getAttribute('data-explain') ?? '', x, bottom ? b.y + 6 : b.y + 14, bottom));
  }
  for (const label of labels) {
    const dot = el('div', { class: 'dot' });
    Object.assign(dot.style, { left: `${label.x}px`, top: `${label.y}px` });
    layer.append(dot, tag(label.name, label.text, label.x + 22, label.y - 18, false));
  }
  // Once the layer is on screen the tags can be measured: push apart those that cover each other.
  queueMicrotask(() => settleTags(layer));
  return layer;
}

function settleTags(layer: HTMLElement): void {
  const scale = layer.getBoundingClientRect().width / WIDTH || 1;
  const placed: { left: number; right: number; top: number; bottom: number }[] = [];
  const boxes = [...layer.querySelectorAll<HTMLElement>('.tag')].map(node => {
    const rect = node.getBoundingClientRect(), base = layer.getBoundingClientRect();
    return { node, left: (rect.left - base.left) / scale, top: (rect.top - base.top) / scale, width: rect.width / scale, height: rect.height / scale };
  }).sort((a, b) => a.top - b.top);
  for (const box of boxes) {
    let top = box.top;
    for (let tries = 0; tries < 12; tries++) {
      const hit = placed.find(other => box.left < other.right + 8 && box.left + box.width > other.left - 8 && top < other.bottom + 8 && top + box.height > other.top - 8);
      if (!hit) break;
      top = hit.bottom + 10;
    }
    if (top + box.height > HEIGHT - 8) top = box.top;
    box.node.classList.remove('tag-above');
    box.node.style.top = `${top}px`;
    placed.push({ left: box.left, right: box.left + box.width, top, bottom: top + box.height });
  }
}
