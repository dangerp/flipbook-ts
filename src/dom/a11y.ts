/** Accessible name and role of the book, and a polite live region that announces page changes. */
export interface Announcer {
  /** Replace the announced text (screen readers read it when it changes). */
  announce(text: string): void;
}

export function setupAccessibility(
  root: HTMLElement,
  label: string,
): Announcer {
  const doc = root.ownerDocument;
  root.setAttribute("role", "region");
  root.setAttribute("aria-roledescription", "book");
  root.setAttribute("aria-label", label);
  const live = doc.createElement("div");
  live.className = "announcer";
  live.setAttribute("aria-live", "polite");
  live.setAttribute("aria-atomic", "true");
  root.appendChild(live);
  return { announce: (text) => void (live.textContent = text) };
}

export function setLabel(root: HTMLElement, label: string): void {
  root.setAttribute("aria-label", label);
}
