import { describe, expect, expectTypeOf, it } from "vitest";
import {
  Flipbook,
  type FlipbookEvents,
  type FlipbookOptions,
  type FlipbookState,
  type Unsubscribe,
} from "./index";
import { resolvePartial } from "./core/options";

describe("importing the package", () => {
  it("has no DOM side effects (safe to import on the server)", () => {
    expect(typeof document).toBe("undefined");
    expect(typeof Flipbook).toBe("function");
  });
});

describe("public types", () => {
  it("match the documented usage", () => {
    const opts: FlipbookOptions = {
      pages: ["a.jpg", null, "b.jpg"],
      zooms: null,
      forwardDirection: "left",
      startPage: 2,
    };
    expectTypeOf(opts.pages).toEqualTypeOf<(string | null)[]>();
    expectTypeOf<Flipbook["state"]>().toEqualTypeOf<FlipbookState>();
    expectTypeOf<Flipbook["on"]>().toBeFunction();
    expectTypeOf<FlipbookEvents["flip-right-end"]>().toEqualTypeOf<
      [page: number]
    >();
    expectTypeOf<FlipbookEvents["change"]>().toEqualTypeOf<
      [state: FlipbookState]
    >();
    expectTypeOf<ReturnType<Flipbook["on"]>>().toEqualTypeOf<Unsubscribe>();
    // @ts-expect-error pages is required
    const missing: FlipbookOptions = {};
    void missing;
  });
});

describe("resolvePartial (setOptions)", () => {
  it("only touches the given options; undefined restores the default", () => {
    expect(resolvePartial({ flipDuration: 50 })).toEqual({ flipDuration: 50 });
    expect(resolvePartial({ flipDuration: undefined, zooms: null })).toEqual({
      flipDuration: 1000,
      zooms: null,
    });
    expect(resolvePartial({ bogus: 1 } as never)).toEqual({});
  });
});
