/**
 * The implementation-neutral contract every harness page must provide.
 * The test suite talks ONLY to this contract plus the DOM / public CSS classes,
 * so the same specs can run against any implementation (originally the Vue component, now the TypeScript one).
 *
 * Harness page requirements:
 *  - contains `<div id="host">` (the suite sizes it; it is `position: relative`)
 *  - sets `window.__harness` as described below
 *  - the component's root element is `#host > *` and must fill the host (100% x 100%)
 */
export interface HarnessState {
  page: number;
  numPages: number;
  canFlipLeft: boolean;
  canFlipRight: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
}

export type EventName =
  | "flip-left-start"
  | "flip-left-end"
  | "flip-right-start"
  | "flip-right-end"
  | "zoom-start"
  | "zoom-end";

export interface RecordedEvent {
  name: EventName;
  args: unknown[];
  /** Date.now() when emitted (the suite fakes the clock, so this is deterministic) */
  t: number;
}

export interface ZoomAt {
  pageX: number;
  pageY: number;
}

export interface Harness {
  /** Create the component inside #host with these props (camelCase prop names). */
  mount(props: Record<string, unknown>): void;
  /** Merge props into the live component (like a parent re-render). */
  setProps(props: Record<string, unknown>): void;
  /** Destroy the component and remove its DOM. */
  unmount(): void;
  /** Current public state (the "slot props" that are values). */
  state(): HarnessState;
  /** Call a public method (the "slot props" that are functions). */
  invoke(
    method: "flipLeft" | "flipRight" | "zoomIn" | "zoomOut",
    ...args: unknown[]
  ): void;
  /** Every event emitted since mount, in order. */
  events: RecordedEvent[];
}

declare global {
  interface Window {
    __harness: Harness;
  }
}
