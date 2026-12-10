import { expect, it } from "vitest";
import { model } from "../test-support/model";
import { cursor, dragToScroll } from "./cursor";

it("cursor precedence: active, IE, zoom-in, zoom-out, grab, auto", () => {
  expect(cursor(model({ activeCursor: "grabbing" }))).toBe("grabbing");
  expect(cursor(model({ ie: true }))).toBe("auto");
  expect(cursor(model())).toBe("zoom-in");
  expect(cursor(model({ zoomIndex: 2 }))).toBe("zoom-out");
  expect(cursor(model({ clickToZoom: false }))).toBe("grab");
  expect(cursor(model({ clickToZoom: false, dragToFlip: false }))).toBe("auto");
});
it("drag-to-scroll is off once touch events were seen", () => {
  expect(dragToScroll({ hasTouchEvents: false })).toBe(true);
  expect(dragToScroll({ hasTouchEvents: true })).toBe(false);
});
