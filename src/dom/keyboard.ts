export interface KeyActions {
  flipLeft(): void;
  flipRight(): void;
  zoomIn(): void;
  zoomOut(): void;
}

const editable = (el: EventTarget | null): boolean => {
  const e = el as HTMLElement | null;
  if (!e || !e.tagName) return false;
  return e.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName);
};

/** Handles one keydown on the book. Returns true if the key was used (the caller prevents the default action). */
export function handleKey(ev: KeyboardEvent, actions: KeyActions): boolean {
  if (
    ev.defaultPrevented ||
    ev.ctrlKey ||
    ev.altKey ||
    ev.metaKey ||
    editable(ev.target)
  )
    return false;
  switch (ev.key) {
    case "ArrowLeft":
      actions.flipLeft();
      return true;
    case "ArrowRight":
      actions.flipRight();
      return true;
    case "+":
    case "=":
      actions.zoomIn();
      return true;
    case "-":
      actions.zoomOut();
      return true;
    default:
      return false;
  }
}
