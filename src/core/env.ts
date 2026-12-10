/**
 * What the behavior layer needs from the outside world, as plain interfaces: no DOM types, so the
 * behavior can be unit-tested with fakes. The dom layer provides the real implementations.
 */
import type { ZoomAt } from "./types";

export interface ViewportAccess {
  readonly clientWidth: number;
  readonly clientHeight: number;
  scrollLeft: number;
  scrollTop: number;
  getBoundingClientRect(): { left: number; top: number };
}

export interface ImageLoader {
  /** The URL to display now: `url` itself when known to be loaded (or while sizes are unknown), else the loading image. Starts loading as a side effect. */
  load(url: string): string;
  /** Fire and forget: warm the cache. */
  prefetch(url: string): void;
}

export interface Env {
  /** `Date.now()` (looked up at call time so a faked clock is honored) */
  now(): number;
  /** `requestAnimationFrame` (looked up at call time) */
  raf(cb: () => void): void;
  /** The scrollable viewport element, or null before the DOM exists / after destroy */
  viewport(): ViewportAccess | null;
  images: ImageLoader;
}

/** Structural views of DOM events: only what the handlers read. */
export interface TouchLike {
  pageX: number;
  pageY: number;
}
export interface TouchEventLike {
  changedTouches: ArrayLike<TouchLike>;
  cancelable: boolean;
  preventDefault(): void;
}
export interface PointerEventLike extends ZoomAt {
  which?: number;
  pointerId: number;
  target: {
    setPointerCapture(id: number): void;
    releasePointerCapture(id: number): void;
  } | null;
}
export interface MouseEventLike extends ZoomAt {
  which?: number;
}
export interface WheelEventLike extends ZoomAt {
  deltaX: number;
  deltaY: number;
  cancelable: boolean;
  preventDefault(): void;
}

/** The DOM layer calls these; implemented by the behavior layer. */
export interface InputHandlers {
  flipLeft(): void;
  flipRight(): void;
  onTouchStart(ev: TouchEventLike): void;
  onTouchMove(ev: TouchEventLike): void;
  onTouchEnd(ev: TouchEventLike): void;
  onPointerDown(ev: PointerEventLike): void;
  onPointerMove(ev: PointerEventLike): void;
  onPointerUp(ev: PointerEventLike): void;
  onMouseDown(ev: MouseEventLike): void;
  onMouseMove(ev: MouseEventLike): void;
  onMouseUp(ev: MouseEventLike): void;
  onWheel(ev: WheelEventLike): void;
  /** an <img class="page fixed"> finished loading */
  onImageLoad(img: { naturalWidth: number; naturalHeight: number }): void;
}
