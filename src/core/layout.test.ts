import { describe, expect, it } from "vitest";
import { model } from "../test-support/model";
import {
  boundingLeft,
  boundingRight,
  centerOffset,
  centerOffsetSmoothed,
  pageHeight,
  pageScale,
  pageWidth,
  scrollLeftMax,
  scrollLeftMin,
  scrollTopMax,
  scrollTopMin,
  polygonBgSize,
  polygonHeight,
  polygonWidth,
  scrollLeftLimited,
  scrollTopLimited,
  xMargin,
  yMargin,
} from "./layout";

describe("page size", () => {
  it("fits two pages into the view, never scaling up", () => {
    expect(pageScale(model())).toBe(1);
    const small = model({ viewWidth: 400, viewHeight: 300 });
    expect(pageScale(small)).toBe(0.5);
    expect([pageWidth(small), pageHeight(small)]).toEqual([200, 300]);
  });
  it("is 0 x 0 before the first image defines the size", () => {
    const m = model({ imageWidth: null, imageHeight: null });
    expect([pageWidth(m), pageHeight(m)]).toEqual([0, 0]);
  });
  it("centers with margins", () => {
    const m = model({ viewWidth: 1000, viewHeight: 900 });
    expect([xMargin(m), yMargin(m)]).toEqual([100, 150]);
  });
  it("polygon sizes", () => {
    const m = model();
    expect(polygonWidth(m)).toBe("41px"); // ceil(400/10 + 1/zoom)
    expect(polygonHeight(m)).toBe("600px");
    expect(polygonBgSize(m)).toBe("400px 600px");
  });
});

describe("bounding box and centering", () => {
  it("two pages fill the view; the cover alone is centered", () => {
    expect([boundingLeft(model()), boundingRight(model())]).toEqual([0, 800]);
    expect(centerOffset(model())).toBe(0);
    const cover = model({
      pages: [null, "a", "b"],
      firstPage: 0,
      secondPage: 1,
    });
    expect([boundingLeft(cover), boundingRight(cover)]).toEqual([400, 800]);
    expect(centerOffset(cover)).toBe(-200);
    expect(centerOffset({ ...cover, centering: false })).toBe(0);
  });
  it("flip extents widen the box (minX/maxX)", () => {
    const m = model({ minX: -50, maxX: 900 });
    expect([boundingLeft(m), boundingRight(m)]).toEqual([-50, 900]);
  });
  it("single page uses the margins", () => {
    const m = model({ displayedPages: 1, viewWidth: 600, viewHeight: 600 });
    expect([boundingLeft(m), boundingRight(m)]).toEqual([100, 500]);
  });
  it("smoothed offset rounds, null is 0", () => {
    expect(centerOffsetSmoothed({ currentCenterOffset: 2.5 })).toBe(3);
    expect(centerOffsetSmoothed({ currentCenterOffset: null })).toBe(0);
  });
});

describe("scroll limits", () => {
  it("clamp to the zoomed content", () => {
    const m = model({
      zoom: 2,
      currentCenterOffset: 0,
      scrollLeft: 10_000,
      scrollTop: -5,
    });
    expect(scrollLeftLimited(m)).toBe(800); // (800 + 0) * 2 - 800
    expect(scrollTopLimited(m)).toBe(0);
  });
  it("content smaller than the view is centered, not scrollable", () => {
    const m = model({ zoom: 1, currentCenterOffset: 0, scrollLeft: 123 });
    expect(scrollLeftLimited(m)).toBe(0);
  });
});

describe("exact arithmetic (kills arithmetic/boundary mutants)", () => {
  it("pageScale picks the tighter axis and caps at 1", () => {
    expect(
      pageScale(model({ viewWidth: 600, viewHeight: 1000, displayedPages: 2 })),
    ).toBe(0.75); // width bound: 300/400
    expect(pageScale(model({ viewWidth: 1600, viewHeight: 300 }))).toBe(0.5); // height bound
    expect(pageScale(model({ viewWidth: 800, viewHeight: 600 }))).toBe(1); // exactly fits: not above 1
    expect(
      pageScale(model({ viewWidth: 800, viewHeight: 600, displayedPages: 1 })),
    ).toBe(1);
    expect(
      pageScale(
        model({
          viewWidth: 400,
          viewHeight: 300,
          imageWidth: 400,
          imageHeight: 600,
          displayedPages: 1,
        }),
      ),
    ).toBe(0.5);
    expect(
      pageScale(
        model({
          viewWidth: 400,
          viewHeight: 600,
          imageWidth: 400,
          imageHeight: 600,
          displayedPages: 2,
        }),
      ),
    ).toBe(0.5); // vw = 200
    expect(
      pageScale(
        model({
          viewWidth: 800,
          viewHeight: 300,
          imageWidth: 400,
          imageHeight: 300,
        }),
      ),
    ).toBe(1); // equal axes
  });
  it("polygon width depends on zoom", () => {
    expect(polygonWidth(model({ zoom: 2 }))).toBe("41px"); // ceil(40 + 0.5)
    expect(polygonWidth(model({ zoom: 0.5 }))).toBe("42px"); // ceil(40 + 2)
    expect(polygonWidth(model({ nPolygons: 7 }))).toBe("59px"); // ceil(57.14 + 1)
  });
  it("bounding box: single page ignores the flip extents; two pages are widened but never narrowed", () => {
    const one = model({
      displayedPages: 1,
      viewWidth: 600,
      viewHeight: 600,
      minX: -300,
      maxX: 900,
    });
    expect([boundingLeft(one), boundingRight(one)]).toEqual([100, 500]);
    const two = model({ minX: 300, maxX: 500 });
    expect([boundingLeft(two), boundingRight(two)]).toEqual([0, 800]);
    const cover = model({ pages: [null, "a"], minX: 400, maxX: 800 }); // equal to the page edge
    expect([boundingLeft(cover), boundingRight(cover)]).toEqual([400, 800]);
    const lastLeft = model({ pages: ["a"], firstPage: 0, secondPage: 1 });
    expect([boundingLeft(lastLeft), boundingRight(lastLeft)]).toEqual([0, 400]);
  });
  it("scroll limits, content wider than the view", () => {
    const m = model({ zoom: 2, currentCenterOffset: 10 }); // w = 1600, offset 10
    expect(scrollLeftMin(m)).toBe(20); // (0 + 10) * 2
    expect(scrollLeftMax(m)).toBe(820); // (800 + 10) * 2 - 800
    expect(scrollTopMin(m)).toBe(0);
    expect(scrollTopMax(m)).toBe(600); // (0 + 600) * 2 - 600
  });
  it("scroll limits, content narrower than the view (centered)", () => {
    const m = model({
      zoom: 1,
      currentCenterOffset: 10,
      viewHeight: 1000,
      viewWidth: 1000,
    });
    // page 800 wide x 600 high in a 1000 x 1000 view, zoom 1
    expect(scrollLeftMin(m)).toBe(scrollLeftMax(m));
    expect(scrollLeftMin(m)).toBe((100 + 10) * 1 - (1000 - 800) / 2); // (boundingLeft + offset) - (view - w) / 2
    expect(scrollTopMin(m)).toBe(scrollTopMax(m));
    expect(scrollTopMin(m)).toBe(200 - (1000 - 600) / 2);
  });
  it("exactly view-sized content counts as not smaller", () => {
    const m = model({ zoom: 1, currentCenterOffset: 0 }); // 800 x 600 in 800 x 600
    expect(scrollLeftMin(m)).toBe(0);
    expect(scrollLeftMax(m)).toBe(0);
    expect(scrollTopMax(m)).toBe(0);
    const m2 = model({ zoom: 1.5, currentCenterOffset: 0, viewHeight: 900 }); // h = 900 = view: not smaller
    expect(scrollTopMax(m2)).toBe((150 + 600) * 1.5 - 900);
    expect(scrollTopMin(m2)).toBe(150 * 1.5);
  });
});
