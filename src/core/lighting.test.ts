import { describe, expect, it } from "vitest";
import { computeLighting } from "./lighting";

describe("computeLighting", () => {
  it("is dark where the page turns away and has no shade face-on", () => {
    const flat = computeLighting(0, 0, 0.4, 0.6, false);
    expect(flat).toContain("rgba(0, 0, 0, 0)");
    const turned = computeLighting(90, 0, 0.4, 0, false);
    expect(Number(turned.match(/rgba\(0, 0, 0, ([\d.]+)\)/)![1])).toBeCloseTo(
      0.6,
      10,
    ); // 1 - ambient
  });
  it("ambient >= 1 and gloss 0 produce nothing", () => {
    expect(computeLighting(45, 5, 1, 0, false)).toBe("");
  });
  it("IE has no gloss", () => {
    expect(computeLighting(10, 5, 0.4, 0.6, true)).not.toContain(
      "255, 255, 255",
    );
    expect(computeLighting(10, 5, 0.4, 0.6, false)).toContain("255, 255, 255");
  });
  it("specular peaks where the angle meets the light", () => {
    const g = computeLighting(-30, 0, 1, 1, false);
    expect(g).toContain("rgba(255, 255, 255, 1)");
  });
});
