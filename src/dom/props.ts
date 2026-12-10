/**
 * Minimal "patch what changed" helpers (what Vue's patchProp did): never re-assign an unchanged value
 * (re-assigning an <img> src would restart loading and fire `load` again).
 */
const cache = new WeakMap<object, Record<string, unknown>>();

function last(el: object): Record<string, unknown> {
  let c = cache.get(el);
  if (!c) cache.set(el, (c = {}));
  return c;
}

export function setStyle(
  el: HTMLElement,
  name: string,
  value: string | number | null | undefined,
): void {
  const v = value === null || value === undefined ? "" : String(value);
  const c = last(el);
  if (c["s:" + name] === v) return;
  c["s:" + name] = v;
  (el.style as unknown as Record<string, string>)[name] = v;
}

export function setClass(el: HTMLElement, value: string): void {
  const c = last(el);
  if (c["class"] === value) return;
  c["class"] = value;
  el.className = value;
}

export function setSrc(el: HTMLImageElement, value: string | null): void {
  const c = last(el);
  if (c["src"] === value && "src" in c) return;
  c["src"] = value;
  if (value === null) el.removeAttribute("src");
  else el.src = value;
}
