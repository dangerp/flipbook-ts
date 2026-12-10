import { describe, expect, it, vi } from "vitest";
import { MicrotaskRuntime } from "./scheduler";
import type { Runtime } from "./types";

/**
 * The contract every Runtime implementation must satisfy (swap-ready: run this against any new one).
 */
export function runtimeContract(
  name: string,
  make: <S extends object>(initial: S) => Runtime<S>,
): void {
  describe(`Runtime contract: ${name}`, () => {
    it("store.get reflects writes immediately and returns a new snapshot per write", () => {
      const rt = make({ a: 1, b: 2 });
      const before = rt.store.get();
      rt.store.set({ a: 5 });
      expect(rt.store.get()).toEqual({ a: 5, b: 2 });
      expect(rt.store.get()).not.toBe(before);
      expect(before.a).toBe(1);
    });

    it("does not call watchers for the initial state", () => {
      const rt = make({ a: 1 });
      const run = vi.fn();
      rt.watch((s) => s.a, run);
      rt.flushSync();
      expect(run).not.toHaveBeenCalled();
    });

    it("calls a watcher once per flush with (next, prev), however many writes", () => {
      const rt = make({ a: 1 });
      const run = vi.fn();
      rt.watch((s) => s.a, run);
      rt.store.set({ a: 2 });
      rt.store.set({ a: 3 });
      rt.flushSync();
      expect(run).toHaveBeenCalledTimes(1);
      expect(run).toHaveBeenCalledWith(3, 1);
    });

    it("skips a watcher whose value ended up unchanged; supports custom equality", () => {
      const rt = make({ a: 1, o: { n: 1 } });
      const run = vi.fn();
      const runObj = vi.fn();
      rt.watch((s) => s.a, run);
      rt.watch((s) => ({ n: s.o.n }), runObj, {
        equals: (x, y) => x.n === y.n,
      });
      rt.store.set({ a: 2 });
      rt.store.set({ a: 1, o: { n: 1 } });
      rt.flushSync();
      expect(run).not.toHaveBeenCalled();
      expect(runObj).not.toHaveBeenCalled();
    });

    it("runs watchers in ascending order, ties in registration order", () => {
      const rt = make({ a: 0 });
      const calls: string[] = [];
      rt.watch(
        (s) => s.a,
        () => calls.push("late"),
        { order: 5 },
      );
      rt.watch(
        (s) => s.a,
        () => calls.push("first-0"),
        { order: 0 },
      );
      rt.watch(
        (s) => s.a,
        () => calls.push("second-0"),
      );
      rt.store.set({ a: 1 });
      rt.flushSync();
      expect(calls).toEqual(["first-0", "second-0", "late"]);
    });

    it("lets a watcher write state that other watchers (earlier or later) react to, within one flush", () => {
      const rt = make({ a: 0, b: 0, c: 0 });
      const seen: string[] = [];
      rt.watch(
        (s) => s.c,
        (c) => seen.push("c=" + c),
        { order: 0 },
      ); // earlier than the writer
      rt.watch(
        (s) => s.a,
        (a) => rt.store.set({ b: a * 10 }),
        { order: 1 },
      );
      rt.watch(
        (s) => s.b,
        (b) => rt.store.set({ c: b + 1 }),
        { order: 2 },
      );
      const render = vi.fn();
      rt.onFlush(render);
      rt.store.set({ a: 1 });
      rt.flushSync();
      expect(seen).toEqual(["c=11"]);
      expect(render).toHaveBeenCalledTimes(1);
      expect(render.mock.calls[0]![0]).toMatchObject({ a: 1, b: 10, c: 11 });
    });

    it("renders once per flush, after watchers, and only when state was written", () => {
      const rt = make({ a: 0 });
      const order: string[] = [];
      rt.watch(
        (s) => s.a,
        () => order.push("watch"),
      );
      rt.onFlush(() => order.push("render"));
      rt.flushSync();
      expect(order).toEqual([]);
      rt.store.set({ a: 1 });
      rt.store.set({ a: 2 });
      rt.flushSync();
      expect(order).toEqual(["watch", "render"]);
    });

    it("flushes asynchronously (microtask) by itself, exactly once", async () => {
      const rt = make({ a: 0 });
      const render = vi.fn();
      rt.onFlush(render);
      rt.store.set({ a: 1 });
      rt.store.set({ a: 2 });
      expect(render).not.toHaveBeenCalled();
      await Promise.resolve();
      expect(render).toHaveBeenCalledTimes(1);
      await Promise.resolve();
      expect(render).toHaveBeenCalledTimes(1);
    });

    it("flushSync consumes the pending flush (no second run from the microtask)", async () => {
      const rt = make({ a: 0 });
      const render = vi.fn();
      rt.onFlush(render);
      rt.store.set({ a: 1 });
      rt.flushSync();
      await Promise.resolve();
      expect(render).toHaveBeenCalledTimes(1);
    });

    it("a render that writes state is followed by another settle + render", () => {
      const rt = make({ a: 0, b: 0 });
      const seen: number[] = [];
      rt.onFlush((s) => {
        seen.push(s.b);
        if (s.b < 2) rt.store.set({ b: s.b + 1 });
      });
      rt.store.set({ a: 1 });
      rt.flushSync();
      expect(seen).toEqual([0, 1, 2]);
    });

    it("fails loudly when watchers never settle", () => {
      const rt = make({ a: 0 });
      rt.watch(
        (s) => s.a,
        () => rt.store.set({ a: rt.store.get().a + 1 }),
      );
      rt.store.set({ a: 1 });
      expect(() => rt.flushSync()).toThrow(/settle/);
    });

    it("an exception in a watcher propagates and does not wedge later flushes", () => {
      const rt = make({ a: 0, b: 0 });
      let boom = true;
      rt.watch(
        (s) => s.a,
        () => {
          if (boom) throw new Error("boom");
        },
      );
      const render = vi.fn();
      rt.onFlush(render);
      rt.store.set({ a: 1 });
      expect(() => rt.flushSync()).toThrow("boom");
      boom = false;
      rt.store.set({ b: 1 });
      rt.flushSync();
      expect(render).toHaveBeenCalled();
    });

    it("destroy stops all flushing, writes still apply", async () => {
      const rt = make({ a: 0 });
      const render = vi.fn();
      const run = vi.fn();
      rt.onFlush(render);
      rt.watch((s) => s.a, run);
      rt.destroy();
      rt.store.set({ a: 1 });
      rt.flushSync();
      await Promise.resolve();
      expect(render).not.toHaveBeenCalled();
      expect(run).not.toHaveBeenCalled();
      expect(rt.store.get().a).toBe(1);
    });
  });
}

runtimeContract("MicrotaskRuntime", (initial) => new MicrotaskRuntime(initial));
