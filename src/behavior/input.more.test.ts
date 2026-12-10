import { describe, expect, it, vi } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { createInputHandlers } from "./input";

const m = (pageX: number, pageY = 300) => ({ pageX, pageY, which: 1 });
const touch = (pageX: number, pageY = 300, cancelable = true) => {
  const preventDefault = vi.fn();
  return {
    ev: { changedTouches: [{ pageX, pageY }], cancelable, preventDefault },
    preventDefault,
  };
};
const target = () => ({
  setPointerCapture: vi.fn(),
  releasePointerCapture: vi.fn(),
});
const middle = { currentPage: 2, firstPage: 2, secondPage: 3 };

describe("swipe start", () => {
  it("shows the grab cursor only when dragging flips", () => {
    const a = fakeCtx();
    createInputHandlers(a.ctx).onMouseDown(m(100));
    expect(a.get()).toMatchObject({
      activeCursor: "grab",
      touchStartX: 100,
      touchStartY: 300,
      maxMove: 0,
    });
    const b = fakeCtx({}, { dragToFlip: false });
    createInputHandlers(b.ctx).onMouseDown(m(100));
    expect(b.get().activeCursor).toBeNull();
  });
  it("zoomed: remembers the scroll position and shows the scroll cursor", () => {
    const t = fakeCtx({ zoom: 2 });
    t.viewport.scrollLeft = 30;
    t.viewport.scrollTop = 40;
    createInputHandlers(t.ctx).onMouseDown(m(100));
    expect(t.get()).toMatchObject({
      startScrollLeft: 30,
      startScrollTop: 40,
      activeCursor: "all-scroll",
    });
  });
});

describe("swipe move", () => {
  it("ignores moves without a start", () => {
    const t = fakeCtx(middle);
    createInputHandlers(t.ctx).onMouseMove(m(10));
    expect(t.get().maxMove).toBe(0);
    expect(t.get().flip.direction).toBeNull();
  });
  it("tracks the largest movement on either axis", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(m(100, 100));
    h.onMouseMove(m(105, 100));
    h.onMouseMove(m(100, 130));
    h.onMouseMove(m(102, 101));
    expect(t.get().maxMove).toBe(30);
  });
  it("starts a flip at exactly swipeMin, in the drag direction", () => {
    const r = fakeCtx(middle);
    const hr = createInputHandlers(r.ctx);
    hr.onMouseDown(m(100));
    hr.onMouseMove(m(98));
    expect(r.get().flip.direction).toBeNull();
    hr.onMouseMove(m(97));
    expect(r.get().flip.direction).toBe("right");
    const l = fakeCtx(middle);
    const hl = createInputHandlers(l.ctx);
    hl.onMouseDown(m(100));
    hl.onMouseMove(m(102));
    expect(l.get().flip.direction).toBeNull();
    hl.onMouseMove(m(103));
    expect(l.get().flip.direction).toBe("left");
  });
  it("does not flip where it is impossible, or with dragToFlip off", () => {
    const first = fakeCtx(); // first page: no flipping left
    const h = createInputHandlers(first.ctx);
    h.onMouseDown(m(100));
    h.onMouseMove(m(200));
    expect(first.get().flip.direction).toBeNull();
    const off = fakeCtx(middle, { dragToFlip: false });
    const ho = createInputHandlers(off.ctx);
    ho.onMouseDown(m(100));
    ho.onMouseMove(m(10));
    expect(off.get().flip.direction).toBeNull();
  });
  it("vertical drags do not flip; an exactly diagonal one counts as horizontal", () => {
    const v = fakeCtx(middle);
    const hv = createInputHandlers(v.ctx);
    hv.onMouseDown(m(100, 100));
    hv.onMouseMove(m(90, 150));
    expect(v.get().flip.direction).toBeNull();
    expect(v.get().activeCursor).toBe("grab");
    const d = fakeCtx(middle);
    const hd = createInputHandlers(d.ctx);
    hd.onMouseDown(m(100, 100));
    hd.onMouseMove(m(90, 110));
    expect(d.get().flip.direction).toBe("right");
    expect(d.get().activeCursor).toBe("grabbing");
  });
  it("progress is the distance in page widths, capped at 1", () => {
    const r = fakeCtx(middle);
    const hr = createInputHandlers(r.ctx);
    hr.onMouseDown(m(600));
    hr.onMouseMove(m(500));
    expect(r.get().flip.progress).toBe(0.25);
    hr.onMouseMove(m(50));
    expect(r.get().flip.progress).toBe(1);
    const l = fakeCtx(middle);
    const hl = createInputHandlers(l.ctx);
    hl.onMouseDown(m(100));
    hl.onMouseMove(m(300));
    expect(l.get().flip.progress).toBe(0.5);
    hl.onMouseMove(m(700));
    expect(l.get().flip.progress).toBe(1);
  });
  it("zoomed: drags scroll (mouse only), nothing flips", () => {
    const t = fakeCtx({ ...middle, zoom: 2 });
    t.viewport.scrollLeft = 100;
    t.viewport.scrollTop = 50;
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(m(300, 300));
    h.onMouseMove(m(280, 310));
    expect([t.get().scrollLeft, t.get().scrollTop]).toEqual([120, 40]);
    expect(t.get().flip.direction).toBeNull();
    const touchy = fakeCtx({ ...middle, zoom: 2, hasTouchEvents: true });
    touchy.viewport.scrollLeft = 100;
    const ht = createInputHandlers(touchy.ctx);
    ht.onTouchStart(touch(300).ev);
    ht.onTouchMove(touch(280).ev);
    expect(touchy.get().scrollLeft).toBe(0); // touch scrolls natively
  });
});

describe("touch move prevents scrolling only for horizontal flip drags", () => {
  it("cancelable horizontal drag: prevented", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onTouchStart(touch(300).ev);
    const mv = touch(200);
    h.onTouchMove(mv.ev);
    expect(mv.preventDefault).toHaveBeenCalledTimes(1);
    const nc = touch(150, 300, false);
    h.onTouchMove(nc.ev);
    expect(nc.preventDefault).not.toHaveBeenCalled();
  });
  it("vertical drag and zoomed drag: not prevented", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onTouchStart(touch(300, 300).ev);
    const v = touch(298, 400);
    h.onTouchMove(v.ev);
    expect(v.preventDefault).not.toHaveBeenCalled();
    const z = fakeCtx({ ...middle, zoom: 2 });
    const hz = createInputHandlers(z.ctx);
    hz.onTouchStart(touch(300).ev);
    const zm = touch(200);
    hz.onTouchMove(zm.ev);
    expect(zm.preventDefault).not.toHaveBeenCalled();
  });
  it("without a start it does nothing", () => {
    const t = fakeCtx(middle);
    const mv = touch(200);
    createInputHandlers(t.ctx).onTouchMove(mv.ev);
    expect(mv.preventDefault).not.toHaveBeenCalled();
  });
});

describe("swipe end", () => {
  it("a tap (little movement) zooms when clickToZoom, not at swipeMin", () => {
    const tap = fakeCtx(middle);
    const h = createInputHandlers(tap.ctx);
    h.onTouchStart(touch(100).ev);
    h.onTouchEnd(touch(101).ev);
    expect(tap.get().zooming).toBe(true);
    const edge = fakeCtx(middle);
    const he = createInputHandlers(edge.ctx);
    he.onMouseDown(m(100));
    he.onMouseMove(m(103, 300)); // maxMove = 3 = swipeMin
    he.onMouseUp(m(103));
    expect(edge.get().zooming).toBe(false);
    const off = fakeCtx(middle, { clickToZoom: false });
    const ho = createInputHandlers(off.ctx);
    ho.onMouseDown(m(100));
    ho.onMouseUp(m(100));
    expect(off.get().zooming).toBe(false);
  });
  it("a release exactly at a quarter reverts, just past it completes", () => {
    const run = (dx: number) => {
      const t = fakeCtx(middle);
      const h = createInputHandlers(t.ctx);
      h.onMouseDown(m(600));
      h.onMouseMove(m(600 - dx));
      t.advance(48);
      h.onMouseUp(m(600 - dx));
      t.advance(1500);
      h.onImageLoad({ naturalWidth: 1, naturalHeight: 1 });
      t.rt.flushSync();
      return t.get().currentPage;
    };
    expect(run(100)).toBe(2); // progress 0.25: reverted
    expect(run(104)).toBe(4); // 0.26: completed
  });
  it("ends the swipe: cursor and start cleared; a second release is ignored", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(m(100));
    h.onMouseUp(m(100));
    expect(t.get()).toMatchObject({ touchStartX: null, activeCursor: null });
    t.advance(600);
    const zoom = t.get().zoom;
    h.onMouseUp(m(100));
    expect(t.get().zoom).toBe(zoom);
    expect(t.get().zooming).toBe(false);
  });
  it("a release during an automatic flip does not restart it", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onMouseDown(m(600));
    h.onMouseMove(m(300));
    t.rt.store.set({ flip: { ...t.get().flip, auto: true } });
    h.onMouseUp(m(300));
    expect(t.events).toEqual([]);
  });
});

describe("pointer events", () => {
  it("capture the pointer on press and release it on lift", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    const tg = target();
    h.onPointerDown({ ...m(100), pointerId: 7, target: tg });
    expect(tg.setPointerCapture).toHaveBeenCalledWith(7);
    h.onPointerUp({ ...m(100), pointerId: 7, target: tg });
    expect(tg.releasePointerCapture).toHaveBeenCalledWith(7);
  });
  it("survive targets that cannot capture", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    const bad = {
      setPointerCapture() {
        throw new Error("x");
      },
      releasePointerCapture() {
        throw new Error("y");
      },
    };
    expect(() =>
      h.onPointerDown({ ...m(100), pointerId: 1, target: bad }),
    ).not.toThrow();
    expect(() =>
      h.onPointerUp({ ...m(100), pointerId: 1, target: bad }),
    ).not.toThrow();
  });
  it("ignore the right button; drag flips like the mouse", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.onPointerDown({
      pageX: 1,
      pageY: 1,
      which: 3,
      pointerId: 1,
      target: target(),
    });
    expect(t.get().touchStartX).toBeNull();
    expect(t.get().hasPointerEvents).toBe(true);
    h.onPointerDown({ ...m(600), pointerId: 1, target: target() });
    h.onPointerMove({ ...m(500), pointerId: 1, target: null });
    expect(t.get().flip.direction).toBe("right");
  });
  it("are ignored once touch events were seen", () => {
    const t = fakeCtx({ ...middle, hasTouchEvents: true });
    const h = createInputHandlers(t.ctx);
    t.rt.store.set({ touchStartX: 600, touchStartY: 300 });
    h.onPointerMove({ ...m(500), pointerId: 1, target: null });
    expect(t.get().flip.direction).toBeNull();
    const tg = target();
    h.onPointerUp({ ...m(500), pointerId: 1, target: tg });
    expect(t.get().touchStartX).toBe(600);
    expect(tg.releasePointerCapture).not.toHaveBeenCalled();
  });
});

describe("mouse events yield to pointer and touch events", () => {
  for (const flag of ["hasPointerEvents", "hasTouchEvents"] as const) {
    it(`ignored when ${flag}`, () => {
      const t = fakeCtx({ ...middle, [flag]: true });
      const h = createInputHandlers(t.ctx);
      h.onMouseDown(m(600));
      expect(t.get().touchStartX).toBeNull();
      t.rt.store.set({ touchStartX: 600, touchStartY: 300 });
      h.onMouseMove(m(400));
      expect(t.get().flip.direction).toBeNull();
      h.onMouseUp(m(400));
      expect(t.get().touchStartX).toBe(600);
    });
  }
  it("ignore the right button", () => {
    const t = fakeCtx(middle);
    createInputHandlers(t.ctx).onMouseDown({ pageX: 1, pageY: 1, which: 2 });
    expect(t.get().touchStartX).toBeNull();
  });
});

describe("wheel", () => {
  const ev = (deltaY: number, deltaX = 0, cancelable = true) => ({
    deltaX,
    deltaY,
    pageX: 5,
    pageY: 5,
    cancelable,
    preventDefault: vi.fn(),
  });
  it("zoom mode: |deltaY| >= 100 zooms (in for negative, out for positive) and is consumed", () => {
    const t = fakeCtx({ zoomIndex: 1, zoom: 2 }, { wheel: "zoom" });
    const h = createInputHandlers(t.ctx);
    const e1 = ev(99);
    h.onWheel(e1);
    expect(t.get().zooming).toBe(false);
    expect(e1.preventDefault).not.toHaveBeenCalled();
    const e2 = ev(100);
    h.onWheel(e2);
    expect(t.get()).toMatchObject({ zooming: true, zoomIndex: 0 });
    expect(e2.preventDefault).toHaveBeenCalled();
    const u = fakeCtx({}, { wheel: "zoom" });
    const hu = createInputHandlers(u.ctx);
    const e3 = ev(-99);
    hu.onWheel(e3);
    expect(u.get().zooming).toBe(false);
    const e4 = ev(-100);
    hu.onWheel(e4);
    expect(u.get()).toMatchObject({ zooming: true, zoomIndex: 1 });
    expect(e4.preventDefault).toHaveBeenCalled();
  });
  it("scroll mode scrolls only a zoomed view, only without touch, and respects cancelable", () => {
    const z = fakeCtx({ zoom: 2 });
    const e = ev(7, 5);
    createInputHandlers(z.ctx).onWheel(e);
    expect([z.get().scrollLeft, z.get().scrollTop]).toEqual([5, 7]);
    expect(e.preventDefault).toHaveBeenCalled();
    const nc = ev(7, 5, false);
    createInputHandlers(fakeCtx({ zoom: 2 }).ctx).onWheel(nc);
    expect(nc.preventDefault).not.toHaveBeenCalled();
    const flat = fakeCtx({ zoom: 1 });
    createInputHandlers(flat.ctx).onWheel(ev(7, 5));
    expect(flat.get().scrollLeft).toBe(0);
    const touchy = fakeCtx({ zoom: 2, hasTouchEvents: true });
    createInputHandlers(touchy.ctx).onWheel(ev(7, 5));
    expect(touchy.get().scrollLeft).toBe(0);
    const zoomMode = fakeCtx({ zoom: 2 }, { wheel: "zoom" });
    createInputHandlers(zoomMode.ctx).onWheel(ev(7, 5));
    expect(zoomMode.get().scrollLeft).toBe(0);
  });
});

describe("click zones", () => {
  it("flipLeft / flipRight handlers flip when possible", () => {
    const t = fakeCtx(middle);
    const h = createInputHandlers(t.ctx);
    h.flipLeft();
    expect(t.get().flip.direction).toBe("left");
    const u = fakeCtx(middle);
    createInputHandlers(u.ctx).flipRight();
    expect(u.get().flip.direction).toBe("right");
  });
});
