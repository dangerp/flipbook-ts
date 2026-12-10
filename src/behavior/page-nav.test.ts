import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { fixFirstPage, goToPage, onResize, preloadImages } from "./page-nav";

describe("onResize", () => {
  it("two pages when wider than tall, one otherwise or when singlePage", () => {
    const t = fakeCtx();
    onResize(t.ctx);
    expect(t.get().displayedPages).toBe(2);
    t.viewport.clientWidth = 400;
    onResize(t.ctx);
    expect(t.get().displayedPages).toBe(1);
    const s = fakeCtx({}, { singlePage: true });
    onResize(s.ctx);
    expect(s.get().displayedPages).toBe(1);
  });
  it("snaps to an even page in two-page mode and resets the flip extents", () => {
    const t = fakeCtx({ currentPage: 3, minX: 5, maxX: 6 });
    onResize(t.ctx);
    expect(t.get()).toMatchObject({
      currentPage: 2,
      minX: Infinity,
      maxX: -Infinity,
    });
  });
});

describe("fixFirstPage / goToPage", () => {
  it("single page skips a null cover", () => {
    const t = fakeCtx({ displayedPages: 1, pages: [null, "a", "b"] });
    fixFirstPage(t.ctx);
    expect(t.get().currentPage).toBe(1);
  });
  it("goToPage maps 1-based pages (with and without cover) and ignores null / the current page", () => {
    const t = fakeCtx();
    goToPage(t.ctx, 3);
    expect(t.get().currentPage).toBe(2);
    goToPage(t.ctx, null);
    goToPage(t.ctx, 3);
    expect(t.get().currentPage).toBe(2);
    const c = fakeCtx({ pages: [null, "a", "b", "c"] });
    goToPage(c.ctx, 1);
    expect(c.get().currentPage).toBe(0);
    goToPage(c.ctx, 2);
    expect(c.get().currentPage).toBe(2);
  });
});

describe("preloadImages", () => {
  it("loads three pages either side", () => {
    const t = fakeCtx({
      currentPage: 3,
      pages: Array.from({ length: 10 }, (_, i) => "p" + i),
    });
    preloadImages(t.ctx);
    expect(t.loaded).toEqual(["p0", "p1", "p2", "p3", "p4", "p5", "p6"]);
  });
});
