import { describe, expect, it } from "vitest";
import { handleKey } from "./keyboard";

const actions = () => {
  const calls: string[] = [];
  return {
    calls,
    a: {
      flipLeft: () => void calls.push("left"),
      flipRight: () => void calls.push("right"),
      zoomIn: () => void calls.push("in"),
      zoomOut: () => void calls.push("out"),
    },
  };
};
const key = (key: string, extra: Record<string, unknown> = {}) =>
  ({
    key,
    defaultPrevented: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    target: { tagName: "DIV" },
    ...extra,
  }) as unknown as KeyboardEvent;

describe("handleKey", () => {
  it("maps arrows to flips and plus/equals/minus to zoom", () => {
    const { a, calls } = actions();
    for (const k of ["ArrowLeft", "ArrowRight", "+", "=", "-"])
      expect(handleKey(key(k), a)).toBe(true);
    expect(calls).toEqual(["left", "right", "in", "in", "out"]);
  });
  it("ignores other keys, modified keys, handled events and form fields", () => {
    const { a, calls } = actions();
    expect(handleKey(key("a"), a)).toBe(false);
    expect(handleKey(key("ArrowRight", { ctrlKey: true }), a)).toBe(false);
    expect(handleKey(key("ArrowRight", { altKey: true }), a)).toBe(false);
    expect(handleKey(key("ArrowRight", { metaKey: true }), a)).toBe(false);
    expect(handleKey(key("ArrowRight", { defaultPrevented: true }), a)).toBe(
      false,
    );
    expect(
      handleKey(key("ArrowRight", { target: { tagName: "INPUT" } }), a),
    ).toBe(false);
    expect(
      handleKey(
        key("ArrowRight", {
          target: { tagName: "DIV", isContentEditable: true },
        }),
        a,
      ),
    ).toBe(false);
    expect(calls).toEqual([]);
  });
});
