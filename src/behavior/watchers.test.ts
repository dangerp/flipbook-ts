import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { flipStart } from "./flip";

describe("watchers", () => {
  it("currentPage keeps first/secondPage in step and preloads", () => {
    const t = fakeCtx({}, {}, true);
    t.ctx.rt.store.set({ currentPage: 4 });
    t.rt.flushSync();
    expect(t.get()).toMatchObject({ firstPage: 4, secondPage: 5 });
    expect(t.loaded.length).toBeGreaterThan(0);
  });

  it("the flipping page widens the bounding box and fades out single pages (no feedback loop)", () => {
    const t = fakeCtx({ displayedPages: 1, viewWidth: 400 }, {}, true);
    flipStart(t.ctx, "right", false);
    t.ctx.rt.store.set({ flip: { ...t.get().flip, progress: 0.85 } });
    t.rt.flushSync();
    expect(t.get().minX).toBeLessThan(Infinity);
    expect(t.get().flip.opacity).toBeCloseTo(0.5, 5);
  });

  it("the first known image size snaps the content center without animation", () => {
    const t = fakeCtx(
      { imageWidth: null, imageHeight: null, pages: [null, "a", "b"] },
      {},
      true,
    );
    t.ctx.rt.store.set({ imageWidth: 400, imageHeight: 600 });
    t.rt.flushSync();
    expect(t.get().currentCenterOffset).toBe(-200);
  });

  it("pages filled in later with a null cover and startPage > 1 advance past the cover", () => {
    const t = fakeCtx({ pages: [], startPage: 3 }, {}, true);
    t.ctx.rt.store.set({ pages: [null, "a", "b", "c"] });
    t.rt.flushSync();
    expect(t.get().currentPage).toBe(1);
  });
});
