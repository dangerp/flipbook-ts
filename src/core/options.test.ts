import { describe, expect, it } from "vitest";
import { resolveOptions, validateOptions } from "./options";

describe("resolveOptions", () => {
  it("fills the legacy defaults", () => {
    const o = resolveOptions({ pages: [] });
    expect(o).toMatchObject({
      flipDuration: 1000,
      zoomDuration: 500,
      zooms: [1, 2, 4],
      perspective: 2400,
      nPolygons: 10,
      ambient: 0.4,
      gloss: 0.6,
      swipeMin: 3,
      singlePage: false,
      forwardDirection: "right",
      centering: true,
      startPage: null,
      clickToZoom: true,
      dragToFlip: true,
      wheel: "scroll",
    });
  });
  it("treats null as a value and undefined as missing", () => {
    expect(resolveOptions({ zooms: null }).zooms).toBeNull();
    expect(resolveOptions({ zooms: undefined }).zooms).toEqual([1, 2, 4]);
  });
  it("never shares default arrays between calls", () => {
    expect(resolveOptions({}).zooms).not.toBe(resolveOptions({}).zooms);
  });
});

describe("validateOptions", () => {
  it("requires pages only when asked", () => {
    expect(validateOptions({})).toHaveLength(1);
    expect(validateOptions({}, { required: false })).toEqual([]);
  });
  it("reports wrong types", () => {
    expect(
      validateOptions({
        pages: [],
        flipDuration: "x" as never,
        forwardDirection: "up" as never,
      }),
    ).toHaveLength(2);
  });
});

describe("validateOptions in detail", () => {
  const bad: [string, unknown, RegExp][] = [
    ["pagesHiRes", "x", /pagesHiRes.*array/],
    ["flipDuration", "x", /flipDuration.*number/],
    ["zoomDuration", "x", /zoomDuration.*number/],
    ["perspective", "x", /perspective.*number/],
    ["nPolygons", "x", /nPolygons.*number/],
    ["ambient", "x", /ambient.*number/],
    ["gloss", "x", /gloss.*number/],
    ["swipeMin", "x", /swipeMin.*number/],
    ["singlePage", "x", /singlePage.*boolean/],
    ["centering", "x", /centering.*boolean/],
    ["clickToZoom", "x", /clickToZoom.*boolean/],
    ["dragToFlip", "x", /dragToFlip.*boolean/],
    ["loadingImage", 5, /loadingImage.*string/],
    ["wheel", 5, /wheel.*string/],
    ["forwardDirection", "up", /forwardDirection.*"left" or "right"/],
    ["motion", "fast", /motion.*"auto", "full" or "reduced"/],
    ["keyboard", "yes", /keyboard.*boolean/],
    ["label", 3, /label.*string/],
    ["zooms", "x", /zooms.*array or null/],
    ["startPage", "x", /startPage.*number or null/],
  ];
  for (const [name, value, re] of bad) {
    it(`reports a wrong ${name}`, () => {
      const problems = validateOptions({ pages: [], [name]: value } as never);
      expect(problems).toHaveLength(1);
      expect(problems[0]).toMatch(re);
    });
  }
  it("accepts valid and null/undefined values", () => {
    expect(
      validateOptions({
        pages: [],
        zooms: null,
        startPage: null,
        forwardDirection: "left",
        wheel: "zoom",
        ambient: undefined,
      }),
    ).toEqual([]);
    expect(validateOptions({ pages: [], zooms: [1, 2], startPage: 3 })).toEqual(
      [],
    );
  });
  it("names the missing pages option", () => {
    expect(validateOptions({})[0]).toMatch(/pages/);
  });
});

describe("defaults", () => {
  it("pages and pagesHiRes default to fresh empty arrays; the loading image is an SVG data URI", () => {
    const a = resolveOptions({});
    expect(a.pages).toEqual([]);
    expect(a.pagesHiRes).toEqual([]);
    expect(a.pagesHiRes).not.toBe(resolveOptions({}).pagesHiRes);
    expect(a.loadingImage.startsWith("data:image/svg+xml;base64,")).toBe(true);
    expect(atob(a.loadingImage.split(",")[1]!)).toContain("<svg");
  });
});
