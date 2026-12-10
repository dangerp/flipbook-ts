import { expect, it } from "vitest";
import { easeIn, easeInOut, easeOut } from "./easing";

it("matches the legacy curves", () => {
  expect(easeIn(0.5)).toBe(0.25);
  expect(easeOut(0.5)).toBe(0.75);
  expect(easeInOut(0.25)).toBe(0.125);
  expect(easeInOut(0.75)).toBe(0.875);
  for (const f of [easeIn, easeOut, easeInOut]) {
    expect(f(0)).toBe(0);
    expect(f(1)).toBe(1);
  }
});
