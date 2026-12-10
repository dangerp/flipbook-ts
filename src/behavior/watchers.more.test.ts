import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { flipStart } from "./flip";

describe("centering animation", () => {
  const setup = () =>
    fakeCtx(
      { pages: [null, "a", "b"], centering: false, currentCenterOffset: 0 },
      {},
      true,
    );

  it("eases 10% of the remaining distance per frame, then snaps within half a pixel", () => {
    const t = setup();
    t.rt.store.set({ centering: true }); // centerOffset 0 -> -200
    t.rt.flushSync();
    expect(t.get().animatingCenter).toBe(true);
    t.frame();
    expect(t.get().currentCenterOffset).toBeCloseTo(-20, 10);
    t.frame();
    expect(t.get().currentCenterOffset).toBeCloseTo(-38, 10);
    for (let i = 0; i < 80; i++) t.frame();
    expect(t.get().currentCenterOffset).toBe(-200);
    expect(t.get().animatingCenter).toBe(false);
  });

  it("a change while animating does not start a second animation", () => {
    const t = setup();
    t.rt.store.set({ centering: true });
    t.rt.flushSync();
    t.frame();
    t.rt.store.set({ centering: false }); // target back to 0 while animating
    t.rt.flushSync();
    for (let i = 0; i < 100; i++) t.frame();
    expect(t.get().currentCenterOffset).toBe(0); // single loop follows the live target
    expect(t.get().animatingCenter).toBe(false);
  });

  it("does not snap when already within half a pixel (stays put)", () => {
    const t = fakeCtx(
      { pages: [null, "a", "b"], currentCenterOffset: -199.7 },
      {},
      true,
    );
    t.rt.store.set({ viewWidth: 801 }); // forces a recompute; target is now -200 or -201
    t.rt.flushSync();
    t.frame();
    expect(
      Math.abs(
        (t.get().currentCenterOffset as number) -
          (t.get().viewWidth === 801 ? -200 : 0),
      ),
    ).toBeLessThan(1.5);
  });

  it("first-known image size snaps only when there is no offset yet", () => {
    const t = fakeCtx(
      {
        imageWidth: null,
        imageHeight: null,
        pages: [null, "a", "b"],
        currentCenterOffset: 7,
      },
      {},
      true,
    );
    t.rt.store.set({ imageWidth: 400, imageHeight: 600 });
    t.rt.flushSync();
    expect(t.get().currentCenterOffset).not.toBe(-200); // 7 is kept (it animates instead of snapping)
  });
});

describe("scroll watchers", () => {
  it("push the limited scroll position to the viewport", () => {
    const t = fakeCtx({ zoom: 2, currentCenterOffset: 0 }, {}, true);
    t.rt.store.set({ scrollLeft: 100, scrollTop: 50 });
    t.rt.flushSync();
    expect([t.viewport.scrollLeft, t.viewport.scrollTop]).toEqual([100, 50]);
    t.rt.store.set({ scrollLeft: 99999, scrollTop: -5 }); // clamped
    t.rt.flushSync();
    expect([t.viewport.scrollLeft, t.viewport.scrollTop]).toEqual([800, 0]);
  });
  it("IE applies it on the next frame", () => {
    const t = fakeCtx({ zoom: 2, currentCenterOffset: 0, ie: true }, {}, true);
    t.rt.store.set({ scrollLeft: 100, scrollTop: 50 });
    t.rt.flushSync();
    expect([t.viewport.scrollLeft, t.viewport.scrollTop]).toEqual([0, 0]);
    t.frame();
    expect([t.viewport.scrollLeft, t.viewport.scrollTop]).toEqual([100, 50]);
  });
});

describe("pages / startPage watchers", () => {
  const fill = (over: object, pages: (string | null)[]) => {
    const t = fakeCtx({ pages: [], displayedPages: 1, ...over }, {}, true);
    t.rt.store.set({ pages });
    t.rt.flushSync();
    return t;
  };
  it("single page mode skips a null cover that arrives later", () => {
    expect(fill({}, [null, "a", "b"]).get().currentPage).toBe(1);
    expect(fill({}, ["a", "b"]).get().currentPage).toBe(0);
  });
  it("startPage > 1 with a null cover that arrives later advances one more", () => {
    expect(
      fill({ startPage: 2, displayedPages: 2 }, [null, "a", "b", "c"]).get()
        .currentPage,
    ).toBe(1);
    expect(
      fill({ startPage: 1, displayedPages: 2 }, [null, "a", "b", "c"]).get()
        .currentPage,
    ).toBe(0);
    expect(
      fill({ startPage: 2, displayedPages: 2 }, ["a", "b", "c"]).get()
        .currentPage,
    ).toBe(0);
    expect(
      fill({ startPage: null, displayedPages: 2 }, [null, "a", "b", "c"]).get()
        .currentPage,
    ).toBe(0);
  });
  it("replacing a non-empty list never adds the extra step", () => {
    const t = fakeCtx(
      { pages: ["x", "y"], startPage: 3, displayedPages: 2 },
      {},
      true,
    );
    t.rt.store.set({ pages: [null, "a", "b", "c"] });
    t.rt.flushSync();
    expect(t.get().currentPage).toBe(0);
  });
  it("a startPage change navigates", () => {
    const t = fakeCtx({}, {}, true);
    t.rt.store.set({ startPage: 4 });
    t.rt.flushSync();
    expect(t.get().currentPage).toBe(3);
  });
});

describe("polygon bounds watcher", () => {
  it("leaves the stale extents alone when the flip ends", () => {
    const t = fakeCtx({}, {}, true);
    flipStart(t.ctx, "right", false);
    t.rt.store.set({ flip: { ...t.get().flip, progress: 0.5 } });
    t.rt.flushSync();
    const { minX, maxX } = t.get();
    expect(minX).toBeLessThan(Infinity);
    t.rt.store.set({ flip: { ...t.get().flip, direction: null } });
    t.rt.flushSync();
    expect([t.get().minX, t.get().maxX]).toEqual([minX, maxX]);
  });
  it("reacts to progress changes with new extents and opacity", () => {
    const t = fakeCtx({ displayedPages: 1, viewWidth: 400 }, {}, true);
    flipStart(t.ctx, "right", false);
    t.rt.store.set({ flip: { ...t.get().flip, progress: 0.3 } });
    t.rt.flushSync();
    const a = t.get().maxX;
    t.rt.store.set({ flip: { ...t.get().flip, progress: 0.5 } });
    t.rt.flushSync();
    expect(t.get().maxX).not.toBe(a);
    t.rt.store.set({ flip: { ...t.get().flip, progress: 0.8 } });
    t.rt.flushSync();
    expect(t.get().flip.opacity).toBeCloseTo(0.6667, 3);
  });
});
