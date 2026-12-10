import { describe, expect, it } from "vitest";
import { planZoom, zoomFrame } from "./zoom-math";

describe("zoom math", () => {
  it("keeps the fixed point still", () => {
    const p = planZoom(1, 2, 0, 0, 100, 50);
    expect([p.endX, p.endY]).toEqual([100, 50]);
    const q = planZoom(2, 4, 100, 50, 100, 50);
    expect([q.endX, q.endY]).toEqual([300, 150]);
  });
  it("animates from start to end, eased; IE jumps", () => {
    const p = planZoom(1, 3, 0, 0, 0, 0);
    expect(zoomFrame(p, 0, 500, false).zoom).toBe(1);
    expect(zoomFrame(p, 250, 500, false).zoom).toBe(2);
    expect(zoomFrame(p, 900, 500, false).zoom).toBe(3);
    expect(zoomFrame(p, 10, 500, true).zoom).toBe(3);
  });
});
