/**
 * Smoke tests: the library works in real browsers (Chromium, Firefox, WebKit). The logic itself is covered by
 * the unit tests in src/; the browser-specific parts (layout, CSS 3D, pointer events, observers) by lifecycle.spec.ts.
 */
import { test, expect, pages, pagesWithCover } from "../helpers/fixtures";

const LANDSCAPE = { width: 800, height: 600 };
const PORTRAIT = { width: 400, height: 600 };
const scale = async (fb: { page: import("@playwright/test").Page }) =>
  Number(
    (
      (await fb.page
        .locator("#host .flipbook-container")
        .getAttribute("style")) ?? ""
    ).match(/scale\(([\d.]+)\)/)?.[1],
  );

test("shows two pages in a landscape container and one in a portrait container", async ({
  fb,
}) => {
  await fb.open({ pages: pages(6) }, LANDSCAPE);
  expect(await fb.fixedSrcs()).toEqual([
    "/fixtures/pages/page-01.svg",
    "/fixtures/pages/page-02.svg",
  ]);
  await fb.setSize(PORTRAIT.width, PORTRAIT.height);
  await fb.advance(100);
  expect(await fb.fixedSrcs()).toEqual(["/fixtures/pages/page-01.svg"]);
});

test("flips forward and back, with events and state", async ({ fb }) => {
  await fb.open({ pages: pages(8) }, LANDSCAPE);
  expect(await fb.state()).toMatchObject({
    page: 1,
    canFlipLeft: false,
    canFlipRight: true,
  });
  await fb.flip("right");
  expect(await fb.state()).toMatchObject({ page: 3, canFlipLeft: true });
  expect(await fb.fixedSrcs()).toEqual([
    "/fixtures/pages/page-03.svg",
    "/fixtures/pages/page-04.svg",
  ]);
  await fb.flip("left");
  expect(await fb.state()).toMatchObject({ page: 1 });
  expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
    ["flip-right-start", [1]],
    ["flip-right-end", [3]],
    ["flip-left-start", [3]],
    ["flip-left-end", [1]],
  ]);
});

test("draws the curl while flipping (polygons with a 3D transform)", async ({
  fb,
}) => {
  await fb.open({ pages: pages(8), flipDuration: 2000 }, LANDSCAPE);
  await fb.invoke("flipRight");
  await fb.advance(800, { settle: false });
  await expect(fb.polygons.first()).toBeVisible();
  expect(await fb.polygons.count()).toBeGreaterThan(0);
  expect(
    await fb.polygons
      .first()
      .evaluate((e) => (e as HTMLElement).style.transform),
  ).toContain("matrix3d");
});

test("dragging a page with the mouse flips it", async ({ fb }) => {
  await fb.open({ pages: pages(8) }, LANDSCAPE);
  await fb.mouseDrag([600, 300], [150, 300], { steps: 6 });
  await fb.advance(1200);
  expect(await fb.state()).toMatchObject({ page: 3 });
});

test("zooms in and out, by API and by clicking a page", async ({ fb }) => {
  await fb.open({ pages: pages(6) }, LANDSCAPE);
  await fb.invoke("zoomIn");
  await fb.advance(700);
  expect(await scale(fb)).toBe(2);
  expect(await fb.state()).toMatchObject({ canZoomIn: true, canZoomOut: true });
  await fb.invoke("zoomOut");
  await fb.advance(700);
  expect(await scale(fb)).toBe(1);
  await fb.mouseClick(400, 300);
  await fb.advance(700);
  expect(await scale(fb)).toBe(2);
});

test("a leading null cover is shown alone and counted once; props update live", async ({
  fb,
}) => {
  await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE);
  expect(await fb.state()).toMatchObject({ page: 1, numPages: 6 });
  expect(await fb.fixedSrcs()).toHaveLength(1);
  await fb.setProps({ pages: pages(4) });
  await fb.advance(100);
  expect(await fb.state()).toMatchObject({ numPages: 4 });
});
