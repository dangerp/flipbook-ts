import { expect, it, vi } from "vitest";
import { Emitter } from "./emitter";

type E = { a: [number]; b: [] };

it("calls listeners in order and supports unsubscribe", () => {
  const e = new Emitter<E>();
  const calls: string[] = [];
  const off = e.on("a", (n) => calls.push("1:" + n));
  e.on("a", (n) => calls.push("2:" + n));
  e.emit("a", 1);
  off();
  e.emit("a", 2);
  expect(calls).toEqual(["1:1", "2:1", "2:2"]);
});
it("allows unsubscribing during emit and clear()", () => {
  const e = new Emitter<E>();
  const f = vi.fn();
  const off = e.on("b", () => {
    off();
    f();
  });
  e.on("b", f);
  e.emit("b");
  e.emit("b");
  expect(f).toHaveBeenCalledTimes(3);
  e.clear();
  e.emit("b");
  expect(f).toHaveBeenCalledTimes(3);
});
