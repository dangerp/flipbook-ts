import { describe, expect, it } from "vitest";
import { flipDurationOf, isReducedMotion, zoomDurationOf } from "./motion";

describe("motion", () => {
  it("decides from the option and the visitor preference", () => {
    expect(isReducedMotion("auto", false)).toBe(false);
    expect(isReducedMotion("auto", true)).toBe(true);
    expect(isReducedMotion("full", true)).toBe(false);
    expect(isReducedMotion("reduced", false)).toBe(true);
  });
  it("shortens both animations to 1 ms when reduced, and leaves them alone otherwise", () => {
    expect(flipDurationOf({ flipDuration: 1000, reducedMotion: false })).toBe(
      1000,
    );
    expect(flipDurationOf({ flipDuration: 1000, reducedMotion: true })).toBe(1);
    expect(zoomDurationOf({ zoomDuration: 500, reducedMotion: false })).toBe(
      500,
    );
    expect(zoomDurationOf({ zoomDuration: 500, reducedMotion: true })).toBe(1);
  });
});
