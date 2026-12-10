import type { Ctx } from "./ctx";
import { get, set, setFlip } from "./ctx";
import {
  didLoadImage,
  flipAuto,
  flipLeft,
  flipRevert,
  flipRight,
  flipStart,
} from "./flip";
import { zoomAt, zoomIn, zoomOut } from "./zoom";
import { dragToScroll } from "../core/cursor";
import type {
  InputHandlers,
  MouseEventLike,
  PointerEventLike,
  TouchEventLike,
  TouchLike,
  WheelEventLike,
} from "../core/env";
import { canFlipLeft, canFlipRight } from "../core/page-model";
import { pageWidth } from "../core/layout";

function swipeStart(c: Ctx, touch: TouchLike): void {
  const m = get(c);
  set(c, { touchStartX: touch.pageX, touchStartY: touch.pageY, maxMove: 0 });
  if (m.zoom <= 1) {
    if (m.dragToFlip) set(c, { activeCursor: "grab" });
  } else {
    const vp = c.env.viewport()!;
    set(c, {
      startScrollLeft: vp.scrollLeft,
      startScrollTop: vp.scrollTop,
      activeCursor: "all-scroll",
    });
  }
}

/** Returns true when the event was a horizontal drag handled for flipping (touchmove then prevents scrolling). */
function swipeMove(c: Ctx, touch: TouchLike): boolean | undefined {
  const m0 = get(c);
  if (m0.touchStartX === null || m0.touchStartX === undefined) return;
  const x = touch.pageX - m0.touchStartX;
  const y = touch.pageY - m0.touchStartY!;
  set(c, { maxMove: Math.max(Math.max(m0.maxMove, Math.abs(x)), Math.abs(y)) });
  if (m0.zoom > 1) {
    if (dragToScroll(m0))
      set(c, {
        scrollLeft: m0.startScrollLeft - x,
        scrollTop: m0.startScrollTop - y,
      });
    return;
  }
  if (!m0.dragToFlip) return;
  if (Math.abs(y) > Math.abs(x)) return;
  set(c, { activeCursor: "grabbing" });
  const pw = pageWidth(get(c));
  if (x > 0) {
    if (
      get(c).flip.direction === null &&
      canFlipLeft(get(c)) &&
      x >= m0.swipeMin
    )
      flipStart(c, "left", false);
    if (get(c).flip.direction === "left")
      setFlip(c, { progress: x / pw > 1 ? 1 : x / pw });
  } else {
    if (
      get(c).flip.direction === null &&
      canFlipRight(get(c)) &&
      x <= -m0.swipeMin
    )
      flipStart(c, "right", false);
    if (get(c).flip.direction === "right")
      setFlip(c, { progress: -x / pw > 1 ? 1 : -x / pw });
  }
  return true;
}

function swipeEnd(c: Ctx, touch: TouchLike): void {
  const m = get(c);
  if (m.touchStartX === null || m.touchStartX === undefined) return;
  if (m.clickToZoom && m.maxMove < m.swipeMin) zoomAt(c, touch);
  const s = get(c);
  if (s.flip.direction !== null && !s.flip.auto) {
    if (s.flip.progress > 1 / 4) flipAuto(c, false);
    else flipRevert(c);
  }
  set(c, { touchStartX: null, activeCursor: null });
}

export function createInputHandlers(c: Ctx): InputHandlers {
  return {
    flipLeft: () => flipLeft(c),
    flipRight: () => flipRight(c),

    onTouchStart(ev: TouchEventLike) {
      set(c, { hasTouchEvents: true });
      swipeStart(c, ev.changedTouches[0]!);
    },
    onTouchMove(ev: TouchEventLike) {
      if (swipeMove(c, ev.changedTouches[0]!)) {
        if (ev.cancelable) ev.preventDefault();
      }
    },
    onTouchEnd(ev: TouchEventLike) {
      swipeEnd(c, ev.changedTouches[0]!);
    },

    onPointerDown(ev: PointerEventLike) {
      set(c, { hasPointerEvents: true });
      if (get(c).hasTouchEvents) return;
      if (ev.which && ev.which !== 1) return; // ignore right-click
      swipeStart(c, ev);
      try {
        ev.target!.setPointerCapture(ev.pointerId);
      } catch {
        /* not capturable */
      }
    },
    onPointerMove(ev: PointerEventLike) {
      if (!get(c).hasTouchEvents) swipeMove(c, ev);
    },
    onPointerUp(ev: PointerEventLike) {
      if (get(c).hasTouchEvents) return;
      swipeEnd(c, ev);
      try {
        ev.target!.releasePointerCapture(ev.pointerId);
      } catch {
        /* not captured */
      }
    },

    onMouseDown(ev: MouseEventLike) {
      const m = get(c);
      if (m.hasTouchEvents || m.hasPointerEvents) return;
      if (ev.which && ev.which !== 1) return; // ignore right-click
      swipeStart(c, ev);
    },
    onMouseMove(ev: MouseEventLike) {
      const m = get(c);
      if (!(m.hasTouchEvents || m.hasPointerEvents)) swipeMove(c, ev);
    },
    onMouseUp(ev: MouseEventLike) {
      const m = get(c);
      if (!(m.hasTouchEvents || m.hasPointerEvents)) swipeEnd(c, ev);
    },

    onWheel(ev: WheelEventLike) {
      const m = get(c);
      if (m.wheel === "scroll" && m.zoom > 1 && dragToScroll(m)) {
        const vp = c.env.viewport()!;
        set(c, {
          scrollLeft: vp.scrollLeft + ev.deltaX,
          scrollTop: vp.scrollTop + ev.deltaY,
        });
        if (ev.cancelable) ev.preventDefault();
      }
      if (m.wheel === "zoom") {
        if (ev.deltaY >= 100) {
          zoomOut(c, ev);
          ev.preventDefault();
        } else if (ev.deltaY <= -100) {
          zoomIn(c, ev);
          ev.preventDefault();
        }
      }
    },

    onImageLoad: (img) => didLoadImage(c, img),
  };
}
