/**
 * Calls `onChange` when the element's size changes (not for the initial observation), using the browser's
 * ResizeObserver. Returns a function that stops watching. Does nothing where ResizeObserver does not exist.
 */
export function watchSize(
  el: Element,
  win: Window & typeof globalThis,
  onChange: () => void,
): () => void {
  const Observer = (win as { ResizeObserver?: typeof ResizeObserver })
    .ResizeObserver;
  if (!Observer) return () => undefined;
  const observer = new Observer(() => onChange());
  observer.observe(el);
  return () => observer.disconnect();
}
