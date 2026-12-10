import type { Env } from "../core/env";
import type { Model } from "../core/model";
import type { FlipbookEvents } from "../core/types";
import type { Runtime } from "../runtime/types";

/** Everything a behavior module may use. */
export interface Ctx {
  rt: Runtime<Model>;
  env: Env;
  emit<K extends keyof FlipbookEvents>(
    name: K,
    ...args: FlipbookEvents[K]
  ): void;
}

export const get = (c: Ctx): Readonly<Model> => c.rt.store.get();
export const set = (c: Ctx, patch: Partial<Model>): void =>
  c.rt.store.set(patch);

/** Merge into `flip` (the only nested state). */
export function setFlip(c: Ctx, patch: Partial<Model["flip"]>): void {
  set(c, { flip: { ...get(c).flip, ...patch } });
}
