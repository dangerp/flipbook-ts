import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { createInputHandlers } from "./input";

const mouse = (pageX: number, pageY = 300) => ({ pageX, pageY, which: 1 });

describe("mouse drag to flip", () => {
  it("starts a flip after swipeMin, follows the pointer, finishes when released past 1/4", () => {
    const t = fakeCtx();
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(mouse(600));
    expect(t.get().activeCursor).toBe("grab");
    h.onMouseMove(mouse(600 - 2));
    expect(t.get().flip.direction).toBeNull(); // below swipeMin
    h.onMouseMove(mouse(600 - 200));
    expect(t.get().flip).toMatchObject({ direction: "right", progress: 0.5 });
    expect(t.get().activeCursor).toBe("grabbing");
    t.advance(48);
    h.onMouseUp(mouse(400));
    t.advance(1200);
    expect(t.get().currentPage).toBe(2);
    expect(t.get().activeCursor).toBeNull();
  });

  it("reverts when released before 1/4", () => {
    const t = fakeCtx();
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(mouse(600));
    h.onMouseMove(mouse(600 - 50));
    t.advance(48);
    h.onMouseUp(mouse(550));
    t.advance(1200);
    expect(t.get().currentPage).toBe(0);
    expect(t.get().flip.progress).toBe(0);
    h.onImageLoad({ naturalWidth: 400, naturalHeight: 600 }); // two-page mode waits for a page image
    expect(t.get().flip.direction).toBeNull();
  });

  it("a click without movement zooms", () => {
    const t = fakeCtx();
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(mouse(100));
    h.onMouseUp(mouse(100));
    expect(t.get().zooming).toBe(true);
  });

  it("ignores the right button", () => {
    const t = fakeCtx();
    const h = createInputHandlers(t.ctx);
    h.onMouseDown({ pageX: 1, pageY: 1, which: 3 });
    expect(t.get().touchStartX).toBeNull();
  });
});

describe("input source precedence", () => {
  it("touch wins over pointer wins over mouse", () => {
    const t = fakeCtx();
    const h = createInputHandlers(t.ctx);
    const target = { setPointerCapture() {}, releasePointerCapture() {} };
    h.onPointerDown({ ...mouse(10), pointerId: 1, target });
    expect(t.get().touchStartX).toBe(10);
    h.onMouseDown(mouse(20)); // mouse events are ignored once pointer events were seen
    expect(t.get().touchStartX).toBe(10);
    h.onTouchStart({
      changedTouches: [{ pageX: 30, pageY: 1 }],
      cancelable: true,
      preventDefault() {},
    });
    expect(t.get()).toMatchObject({ hasTouchEvents: true, touchStartX: 30 });
    h.onPointerDown({ ...mouse(40), pointerId: 1, target });
    expect(t.get().touchStartX).toBe(30);
  });
});

describe("wheel", () => {
  it("zoom mode: big deltas zoom and are consumed", () => {
    const t = fakeCtx({}, { wheel: "zoom" });
    const h = createInputHandlers(t.ctx);
    let prevented = 0;
    h.onWheel({
      deltaX: 0,
      deltaY: -120,
      pageX: 5,
      pageY: 5,
      cancelable: true,
      preventDefault: () => prevented++,
    });
    expect(t.get().zooming).toBe(true);
    expect(prevented).toBe(1);
    const t2 = fakeCtx({}, { wheel: "zoom" });
    createInputHandlers(t2.ctx).onWheel({
      deltaX: 0,
      deltaY: 40,
      pageX: 5,
      pageY: 5,
      cancelable: true,
      preventDefault: () => prevented++,
    });
    expect(t2.get().zooming).toBe(false);
  });

  it("scroll mode scrolls the zoomed view", () => {
    const t = fakeCtx({ zoom: 2 });
    t.viewport.scrollLeft = 10;
    createInputHandlers(t.ctx).onWheel({
      deltaX: 5,
      deltaY: 7,
      pageX: 0,
      pageY: 0,
      cancelable: true,
      preventDefault() {},
    });
    expect([t.get().scrollLeft, t.get().scrollTop]).toEqual([15, 7]);
  });
});
