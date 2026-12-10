import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import { zoomAt, zoomIn, zoomOut } from "./zoom";

describe("zoom", () => {
  it("zooms in over zoomDuration, emitting start and end", () => {
    const t = fakeCtx();
    zoomIn(t.ctx);
    expect(t.get()).toMatchObject({ zooming: true, zoomIndex: 1 });
    expect(t.events).toEqual([{ name: "zoom-start", args: [2] }]);
    t.advance(260);
    expect(t.get().zoom).toBeGreaterThan(1);
    expect(t.get().zoom).toBeLessThan(2);
    t.advance(300);
    expect(t.get()).toMatchObject({ zoom: 2, zooming: false });
    expect(t.events.at(-1)).toEqual({ name: "zoom-end", args: [2] });
  });

  it("keeps the center of the view fixed by default", () => {
    const t = fakeCtx();
    zoomIn(t.ctx);
    t.advance(600);
    expect([t.get().scrollLeft, t.get().scrollTop]).toEqual([400, 300]);
  });

  it("cannot zoom while zooming; zoomOut returns", () => {
    const t = fakeCtx();
    zoomIn(t.ctx);
    zoomIn(t.ctx);
    expect(t.get().zoomIndex).toBe(1);
    t.advance(600);
    zoomOut(t.ctx);
    t.advance(600);
    expect(t.get()).toMatchObject({ zoom: 1, zoomIndex: 0 });
  });

  it("zoomAt cycles through the levels and wraps", () => {
    const t = fakeCtx();
    const at = { pageX: 10, pageY: 10 };
    for (const expected of [2, 4, 1]) {
      zoomAt(t.ctx, at);
      t.advance(600);
      expect(t.get().zoom).toBe(expected);
    }
  });

  it("preloads hi-res images when zooming in", () => {
    const t = fakeCtx({ pagesHiRes: ["h1", "h2"] });
    zoomIn(t.ctx);
    expect(t.loaded).toEqual(
      expect.arrayContaining(["prefetch:h1", "prefetch:h2"]),
    );
  });
});
