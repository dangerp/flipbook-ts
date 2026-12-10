import { expect, it, vi } from "vitest";
import { memoLast } from "./memo";

it("recomputes only when the argument identity changes", () => {
  const fn = vi.fn((o: { n: number }) => o.n * 2);
  const m = memoLast(fn);
  const a = { n: 1 };
  expect([m(a), m(a)]).toEqual([2, 2]);
  expect(fn).toHaveBeenCalledTimes(1);
  expect(m({ n: 1 })).toBe(2);
  expect(fn).toHaveBeenCalledTimes(2);
});
