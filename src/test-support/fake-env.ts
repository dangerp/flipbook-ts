import type { Ctx } from "../behavior/ctx";
import { registerWatchers } from "../behavior/watchers";
import type { Env, ViewportAccess } from "../core/env";
import type { Model } from "../core/model";
import type { FlipbookEvents, FlipbookOptions } from "../core/types";
import { MicrotaskRuntime } from "../runtime/scheduler";
import { model } from "./model";

export class FakeViewport implements ViewportAccess {
  clientWidth = 800;
  clientHeight = 600;
  scrollLeft = 0;
  scrollTop = 0;
  getBoundingClientRect() {
    return { left: 0, top: 0 };
  }
}

/** A behavior context with a manual clock and animation frames (no DOM). */
export function fakeCtx(
  over: Partial<Model> = {},
  opts: Partial<FlipbookOptions> = {},
  withWatchers = false,
) {
  let now = 1000;
  let frames: (() => void)[] = [];
  const viewport = new FakeViewport();
  const loaded: string[] = [];
  const events: { name: string; args: unknown[] }[] = [];
  const env: Env = {
    now: () => now,
    raf: (cb) => void frames.push(cb),
    viewport: () => viewport,
    images: {
      load: (u) => (loaded.push(u), u),
      prefetch: (u) => void loaded.push("prefetch:" + u),
    },
  };
  const rt = new MicrotaskRuntime<Model>(model(over, opts));
  const ctx: Ctx = {
    rt,
    env,
    emit: <K extends keyof FlipbookEvents>(
      name: K,
      ...args: FlipbookEvents[K]
    ) => void events.push({ name, args }),
  };
  if (withWatchers) registerWatchers(ctx);
  return {
    ctx,
    rt,
    viewport,
    events,
    loaded,
    get: () => rt.store.get(),
    /** Run all frames queued so far (callbacks queued meanwhile wait for the next frame) after advancing the clock. */
    frame(ms = 16) {
      now += ms;
      const run = frames;
      frames = [];
      run.forEach((f) => f());
      rt.flushSync();
    },
    /** Advance time in 16ms frames. */
    advance(ms: number) {
      for (let t = 0; t < ms; t += 16) this.frame(16);
    },
  };
}
