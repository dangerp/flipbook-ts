import { describe, expect, it } from "vitest";
import { model } from "../test-support/model";
import {
  canFlipLeft,
  canFlipRight,
  canGoBack,
  canGoForward,
  canZoomIn,
  canZoomOut,
  leftPage,
  numPages,
  pageNumber,
  pagesLabel,
  pageUrl,
  pageUrlLoading,
  rightPage,
  showLeftPage,
  showRightPage,
} from "./page-model";

describe("numPages / pageNumber", () => {
  it("counts pages, not the null cover", () => {
    expect(numPages(model())).toBe(6);
    expect(numPages(model({ pages: [null, "a", "b"] }))).toBe(2);
  });
  it("uses strict null: empty pages is 0, undefined entries count", () => {
    expect(numPages(model({ pages: [] }))).toBe(0);
  });
  it("is 1-based, skipping the cover", () => {
    expect(pageNumber(model({ currentPage: 2 }))).toBe(3);
    expect(pageNumber(model({ pages: [null, "a", "b"], currentPage: 0 }))).toBe(
      1,
    );
    expect(pageNumber(model({ pages: [null, "a", "b"], currentPage: 2 }))).toBe(
      2,
    );
  });
});

describe("pageUrl", () => {
  it("returns null for missing pages and prefers hi-res only when zoomed and settled", () => {
    const m = model({ pagesHiRes: ["h1"] });
    expect(pageUrl(m, 0)).toBe("p1");
    expect(pageUrl(m, 99)).toBeNull();
    expect(pageUrl(m, 0, true)).toBe("p1");
    expect(pageUrl({ ...m, zoom: 2 }, 0, true)).toBe("h1");
    expect(pageUrl({ ...m, zoom: 2, zooming: true }, 0, true)).toBe("p1");
    expect(pageUrl({ ...m, zoom: 2 }, 1, true)).toBe("p2");
  });
  it("indexes pagesHiRes like pages, including a leading null cover slot; empty slots fall back", () => {
    const m = {
      ...model({
        pages: [null, "p1", "p2", "p3"],
        pagesHiRes: [null, "h1", "", "h3"],
      }),
      zoom: 2,
    };
    expect(pageUrl(m, 0, true)).toBeNull();
    expect(pageUrl(m, 1, true)).toBe("h1");
    expect(pageUrl(m, 2, true)).toBe("p2");
    expect(pageUrl(m, 3, true)).toBe("h3");
  });
  it("pageUrlLoading asks the loader, except for settled hi-res", () => {
    const loader = { load: (u: string) => "L:" + u, prefetch: () => undefined };
    const m = model({ pagesHiRes: ["h1"] });
    expect(pageUrlLoading(m, loader, 0)).toBe("L:p1");
    expect(pageUrlLoading({ ...m, zoom: 2 }, loader, 0, true)).toBe("h1");
    expect(pageUrlLoading(m, loader, 99)).toBeNull();
  });
});

describe("flipping possibilities", () => {
  it("forward/back in two-page mode", () => {
    expect(canGoForward(model())).toBe(true);
    expect(canGoBack(model())).toBe(false);
    expect(canGoBack(model({ currentPage: 2 }))).toBe(true);
    expect(canGoForward(model({ currentPage: 4 }))).toBe(false);
  });
  it("never while flipping", () => {
    const flip = { ...model().flip, direction: "right" as const };
    expect(canGoForward(model({ flip }))).toBe(false);
    expect(canGoBack(model({ flip, currentPage: 2 }))).toBe(false);
  });
  it("single page: cannot go back onto a null cover", () => {
    const m = model({
      displayedPages: 1,
      pages: [null, "a", "b"],
      currentPage: 1,
      firstPage: 1,
    });
    expect(canGoBack(m)).toBe(false);
  });
  it("forwardDirection mirrors left/right", () => {
    const m = model();
    expect([canFlipLeft(m), canFlipRight(m)]).toEqual([false, true]);
    const r = model({ forwardDirection: "left" });
    expect([canFlipLeft(r), canFlipRight(r)]).toEqual([true, false]);
  });
});

describe("zoom possibilities", () => {
  it("follows zoomIndex and zooming", () => {
    expect([canZoomIn(model()), canZoomOut(model())]).toEqual([true, false]);
    expect([
      canZoomIn(model({ zoomIndex: 2 })),
      canZoomOut(model({ zoomIndex: 2 })),
    ]).toEqual([false, true]);
    expect(canZoomIn(model({ zooming: true }))).toBe(false);
    expect(canZoomIn(model({ zooms: null }))).toBe(false);
  });
});

describe("which pages are shown where", () => {
  it("two-page: first and second; mirrored for forwardDirection left", () => {
    const m = model({ firstPage: 2, secondPage: 3 });
    expect([leftPage(m), rightPage(m)]).toEqual([2, 3]);
    const r = model({ firstPage: 2, secondPage: 3, forwardDirection: "left" });
    expect([leftPage(r), rightPage(r)]).toEqual([3, 2]);
  });
  it("show flags", () => {
    expect(showLeftPage(model())).toBe(true);
    expect(showRightPage(model())).toBe(true);
    expect(showRightPage(model({ displayedPages: 1 }))).toBe(false);
    expect(showLeftPage(model({ pages: [null, "a"] }))).toBe(false);
  });
});

describe("pagesLabel", () => {
  it("names the pages a screen reader should hear about", () => {
    expect(pagesLabel(model({ currentPage: 2 }))).toBe("Pages 3 and 4 of 6");
    expect(pagesLabel(model({ currentPage: 0, displayedPages: 1 }))).toBe(
      "Page 1 of 6",
    );
  });
  it("counts the lone cover once and skips the null slot", () => {
    const m = model({ pages: [null, "a", "b", "c", "d"], currentPage: 0 });
    expect(pagesLabel(m)).toBe("Page 1 of 4");
    expect(pagesLabel({ ...m, currentPage: 1 })).toBe("Pages 1 and 2 of 4");
    expect(pagesLabel({ ...m, currentPage: 3 })).toBe("Pages 3 and 4 of 4");
  });
  it("names only the last page when the right side is empty", () => {
    expect(pagesLabel(model({ pages: ["a", "b", "c"], currentPage: 2 }))).toBe(
      "Page 3 of 3",
    );
  });
});
