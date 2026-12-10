import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import {
  didLoadImage,
  flipLeft,
  flipRight,
  flipRevert,
  flipStart,
} from "./flip";

describe("automatic flip", () => {
  it("flips forward: events, page change, duration", () => {
    const t = fakeCtx({ firstPage: 0, secondPage: 1 });
    flipRight(t.ctx);
    expect(t.get().flip).toMatchObject({
      direction: "right",
      progress: 0,
      frontImage: "p2",
      backImage: "p3",
    });
    t.advance(32); // two frames: first/secondPage update, then flipAuto starts
    expect(t.events.map((e) => e.name)).toEqual(["flip-right-start"]);
    expect(t.events[0]!.args).toEqual([1]);
    expect(t.get().secondPage).toBe(3);
    t.advance(1100);
    expect(t.events.map((e) => e.name)).toEqual([
      "flip-right-start",
      "flip-right-end",
    ]);
    expect(t.events[1]!.args).toEqual([3]);
    expect(t.get().currentPage).toBe(2);
    expect(t.get().flip.auto).toBe(false);
  });

  it("the flip is kept until the next fixed page image loads (two-page mode)", () => {
    const t = fakeCtx();
    flipRight(t.ctx);
    t.advance(1200);
    expect(t.get().flip.direction).toBe("right");
    didLoadImage(t.ctx, { naturalWidth: 400, naturalHeight: 600 });
    expect(t.get().flip.direction).toBeNull();
  });

  it("single-page forward flip ends immediately", () => {
    const t = fakeCtx({ displayedPages: 1, viewWidth: 400 });
    flipRight(t.ctx);
    t.advance(1200);
    expect(t.get().flip.direction).toBeNull();
    expect(t.get().currentPage).toBe(1);
  });

  it("does nothing when flipping is not possible", () => {
    const t = fakeCtx();
    flipLeft(t.ctx); // at the first page
    expect(t.get().flip.direction).toBeNull();
  });
});

describe("manual flip", () => {
  it("reverts to the start when released early", () => {
    const t = fakeCtx();
    flipStart(t.ctx, "right", false);
    t.advance(48);
    t.ctx.rt.store.set({ flip: { ...t.get().flip, progress: 0.2 } });
    flipRevert(t.ctx);
    t.advance(400);
    expect(t.get().flip.progress).toBe(0);
    expect(t.get().currentPage).toBe(0);
    expect(t.get().flip.auto).toBe(false);
  });
});

describe("first image defines the page size", () => {
  it("stores it once and preloads around the current page", () => {
    const t = fakeCtx({ imageWidth: null, imageHeight: null });
    didLoadImage(t.ctx, { naturalWidth: 300, naturalHeight: 500 });
    didLoadImage(t.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(t.get()).toMatchObject({ imageWidth: 300, imageHeight: 500 });
    expect(t.loaded).toEqual(["p1", "p2", "p3", "p4"]);
  });
});
