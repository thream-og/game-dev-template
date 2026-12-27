type Child = Node | string | null | undefined | false;

interface Props {
  class?: string;
  text?: string;
  attrs?: Record<string, string>;
  onClick?: (event: Event) => void;
}

/** Small helper to build DOM without a library. */
export function el<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, children: Child[] = []): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (props.class) node.className = props.class;
  if (props.text !== undefined) node.textContent = props.text;
  for (const [key, value] of Object.entries(props.attrs ?? {})) node.setAttribute(key, value);
  if (props.onClick) node.addEventListener('click', props.onClick);
  for (const child of children) if (child) node.append(child);
  return node;
}

export function button(label: string, onClick: () => void, options: { class?: string; name?: string; disabled?: boolean } = {}): HTMLButtonElement {
  const node = el('button', { class: options.class ?? 'btn', text: label, attrs: { type: 'button', ...(options.name ? { 'data-action': options.name } : {}) } });
  node.disabled = options.disabled ?? false;
  node.addEventListener('click', onClick);
  return node;
}

export function isVisible(node: Element): boolean {
  return node.getClientRects().length > 0 && getComputedStyle(node).visibility !== 'hidden';
}
