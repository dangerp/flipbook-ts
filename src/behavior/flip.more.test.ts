import { describe, expect, it } from "vitest";
import { fakeCtx } from "../test-support/fake-env";
import {
  didLoadImage,
  flipAuto,
  flipLeft,
  flipRevert,
  flipRight,
  flipStart,
  onImageLoad,
} from "./flip";

const book = {
  pages: ["p1", "p2", "p3", "p4", "p5", "p6"],
  currentPage: 2,
  firstPage: 2,
  secondPage: 3,
};

describe("which images flip (flipStart)", () => {
  it("forward, two pages: the right page turns over onto the one after the spread", () => {
    const t = fakeCtx({ ...book });
    flipStart(t.ctx, "right", false);
    expect(t.get().flip).toMatchObject({
      direction: "right",
      frontImage: "p4",
      backImage: "p5",
      progress: 0,
    });
  });
  it("forward, one page", () => {
    const t = fakeCtx({ ...book, displayedPages: 1 });
    flipStart(t.ctx, "right", false);
    expect(t.get().flip).toMatchObject({ frontImage: "p3", backImage: null });
  });
  it("backward, two pages", () => {
    const t = fakeCtx({ ...book });
    flipStart(t.ctx, "left", false);
    expect(t.get().flip).toMatchObject({
      direction: "left",
      frontImage: "p3",
      backImage: "p2",
    });
  });
  it("backward, one page", () => {
    const t = fakeCtx({ ...book, displayedPages: 1 });
    flipStart(t.ctx, "left", false);
    expect(t.get().flip).toMatchObject({ frontImage: "p2", backImage: null });
  });
  it("forwardDirection left mirrors which direction is forward", () => {
    const t = fakeCtx({ ...book, forwardDirection: "left" });
    flipStart(t.ctx, "left", false);
    expect(t.get().flip).toMatchObject({ frontImage: "p4", backImage: "p5" });
  });
});

describe("first/secondPage catch up two frames after a flip starts", () => {
  it("forward two pages moves the second page", () => {
    const t = fakeCtx({ ...book });
    flipStart(t.ctx, "right", false);
    t.frame();
    expect(t.get()).toMatchObject({ firstPage: 2, secondPage: 3 });
    t.frame();
    expect(t.get()).toMatchObject({ firstPage: 2, secondPage: 5 });
  });
  it("forward one page moves the first page", () => {
    const t = fakeCtx({ ...book, displayedPages: 1 });
    flipStart(t.ctx, "right", false);
    t.advance(32);
    expect(t.get()).toMatchObject({ firstPage: 3, secondPage: 3 });
  });
  it("backward two pages moves the first page back", () => {
    const t = fakeCtx({ ...book });
    flipStart(t.ctx, "left", false);
    t.advance(32);
    expect(t.get()).toMatchObject({ firstPage: 0, secondPage: 3 });
  });
  it("backward one page leaves them alone", () => {
    const t = fakeCtx({ ...book, displayedPages: 1 });
    flipStart(t.ctx, "left", false);
    t.advance(32);
    expect(t.get()).toMatchObject({ firstPage: 2, secondPage: 3 });
  });
  it("a manual flip (auto = false) does not start the animation", () => {
    const t = fakeCtx({ ...book });
    flipStart(t.ctx, "right", false);
    t.advance(64);
    expect(t.events).toEqual([]);
    expect(t.get().flip.auto).toBe(false);
  });
  it("flipLeft / flipRight start flipping in their direction when allowed", () => {
    const t = fakeCtx({ ...book });
    flipLeft(t.ctx);
    expect(t.get().flip.direction).toBe("left");
    const u = fakeCtx({ ...book });
    flipRight(u.ctx);
    expect(u.get().flip.direction).toBe("right");
    const v = fakeCtx({ ...book, currentPage: 4, firstPage: 4, secondPage: 5 });
    flipRight(v.ctx); // end of the book
    expect(v.get().flip.direction).toBeNull();
  });
});

describe("flipAuto timing", () => {
  const started = (over = {}, dir: "left" | "right" = "right") => {
    const t = fakeCtx({ ...book, ...over });
    t.rt.store.set({ flip: { ...t.get().flip, direction: dir } });
    return t;
  };
  it("eased progress follows easeInOut(elapsed / flipDuration)", () => {
    const t = started();
    flipAuto(t.ctx, true);
    expect(t.get().flip.auto).toBe(true);
    t.frame(250);
    expect(t.get().flip.progress).toBeCloseTo(0.125, 10);
    t.frame(250);
    expect(t.get().flip.progress).toBeCloseTo(0.5, 10);
    t.frame(1000);
    expect(t.get().flip.progress).toBe(1);
  });
  it("linear progress when not eased (completing a drag)", () => {
    const t = started();
    flipAuto(t.ctx, false);
    t.frame(250);
    expect(t.get().flip.progress).toBeCloseTo(0.25, 10);
  });
  it("continues from the current progress over the remaining time", () => {
    const t = started();
    t.rt.store.set({ flip: { ...t.get().flip, progress: 0.5 } });
    flipAuto(t.ctx, false);
    t.frame(100); // duration = 500 ms
    expect(t.get().flip.progress).toBeCloseTo(0.7, 10);
  });
  it("finishing forward adds a spread; backward removes one", () => {
    const f = started();
    flipAuto(f.ctx, false);
    f.frame(2000);
    expect(f.get().currentPage).toBe(4);
    const b = started({}, "left");
    flipAuto(b.ctx, false);
    b.frame(2000);
    expect(b.get().currentPage).toBe(0);
    expect(b.events.map((e) => e.name)).toEqual([
      "flip-left-start",
      "flip-left-end",
    ]);
  });
  it("single page: forward ends at once, backward waits for a page image", () => {
    const f = started({ displayedPages: 1 });
    flipAuto(f.ctx, false);
    f.frame(2000);
    expect(f.get().flip.direction).toBeNull();
    expect(f.get().currentPage).toBe(3);
    const b = started({ displayedPages: 1 }, "left");
    flipAuto(b.ctx, false);
    b.frame(2000);
    expect(b.get().flip.direction).toBe("left");
    expect(b.get().currentPage).toBe(1);
    didLoadImage(b.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(b.get().flip.direction).toBeNull();
  });
  it("forwardDirection left: left is forward", () => {
    const t = started({ forwardDirection: "left", displayedPages: 1 }, "left");
    flipAuto(t.ctx, false);
    t.frame(2000);
    expect(t.get().currentPage).toBe(3);
    expect(t.get().flip.direction).toBeNull();
  });
});

describe("flipRevert", () => {
  const half = (over = {}, dir: "left" | "right" = "right") => {
    const t = fakeCtx({ ...book, ...over });
    t.rt.store.set({
      flip: { ...t.get().flip, direction: dir, progress: 0.5 },
    });
    return t;
  };
  it("runs back to 0 over flipDuration * progress", () => {
    const t = half();
    flipRevert(t.ctx);
    expect(t.get().flip.auto).toBe(true);
    t.frame(250);
    expect(t.get().flip.progress).toBeCloseTo(0.25, 10);
    t.frame(300);
    expect(t.get().flip.progress).toBe(0);
  });
  it("restores first/secondPage", () => {
    const t = half({ firstPage: 0, secondPage: 5 });
    flipRevert(t.ctx);
    t.frame(1000);
    expect(t.get()).toMatchObject({ firstPage: 2, secondPage: 3 });
  });
  it("single page: reverting a backward flip ends immediately; a forward one waits for an image", () => {
    const back = half({ displayedPages: 1 }, "left");
    flipRevert(back.ctx);
    back.frame(1000);
    expect(back.get().flip.direction).toBeNull();
    const fwd = half({ displayedPages: 1 }, "right");
    flipRevert(fwd.ctx);
    fwd.frame(1000);
    expect(fwd.get().flip.direction).toBe("right");
    didLoadImage(fwd.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(fwd.get().flip.direction).toBeNull();
  });
  it("two pages wait for an image", () => {
    const t = half();
    flipRevert(t.ctx);
    t.frame(1000);
    expect(t.get().flip.direction).toBe("right");
    expect(t.get().flip.auto).toBe(false);
  });
});

describe("image load counting", () => {
  it("runs the callback after `trigger` loads, once", () => {
    const t = fakeCtx();
    let n = 0;
    onImageLoad(t.ctx, 2, () => n++);
    didLoadImage(t.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(n).toBe(0);
    expect(t.get().nImageLoad).toBe(1);
    didLoadImage(t.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(n).toBe(1);
    expect(t.get().imageLoadCallback).toBeNull();
    didLoadImage(t.ctx, { naturalWidth: 1, naturalHeight: 1 });
    expect(n).toBe(1);
  });
});
