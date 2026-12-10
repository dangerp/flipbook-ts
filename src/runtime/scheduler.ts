import type { Runtime, Store, WatchOptions } from "./types";

interface Watcher<S> {
  select: (s: Readonly<S>) => unknown;
  run: (next: never, prev: never) => void;
  equals: (a: never, b: never) => boolean;
  order: number;
  seq: number;
  last: unknown;
}

const MAX_PASSES = 100;

/**
 * Plain mutable-snapshot store + microtask flush. Reproduces the timing of the legacy (Vue) component:
 * writes are immediate, watchers and rendering run once, asynchronously, in a flush; watchers run to a
 * fixed point before the render.
 */
export class MicrotaskRuntime<S extends object>
  implements Runtime<S>, Store<S>
{
  readonly store: Store<S> = this;
  private state: S;
  private watchers: Watcher<S>[] = [];
  private renderFn: ((s: Readonly<S>) => void) | null = null;
  private scheduled = false;
  private dirty = false;
  private flushing = false;
  private destroyed = false;
  private seq = 0;

  constructor(initial: S) {
    this.state = initial;
  }

  get(): Readonly<S> {
    return this.state;
  }

  set(patch: Partial<S>): void {
    this.state = { ...this.state, ...patch };
    this.dirty = true;
    this.schedule();
  }

  watch<V>(
    select: (s: Readonly<S>) => V,
    run: (next: V, prev: V) => void,
    opts: WatchOptions<V> = {},
  ): void {
    const w: Watcher<S> = {
      select,
      run: run as Watcher<S>["run"],
      equals: (opts.equals ?? Object.is) as Watcher<S>["equals"],
      order: opts.order ?? 0,
      seq: this.seq++,
      last: select(this.state),
    };
    this.watchers.push(w);
    this.watchers.sort((a, b) => a.order - b.order || a.seq - b.seq);
  }

  onFlush(render: (s: Readonly<S>) => void): void {
    this.renderFn = render;
  }

  flushSync(): void {
    if (this.destroyed || this.flushing) return;
    this.scheduled = false;
    this.flush();
  }

  destroy(): void {
    this.destroyed = true;
    this.watchers = [];
    this.renderFn = null;
  }

  private schedule(): void {
    // writes made during a flush are consumed by that flush's own loops
    if (this.scheduled || this.destroyed || this.flushing) return;
    this.scheduled = true;
    queueMicrotask(() => {
      if (!this.scheduled) return; // flushSync already ran it
      this.scheduled = false;
      if (!this.destroyed && !this.flushing) this.flush();
    });
  }

  private flush(): void {
    this.flushing = true;
    try {
      for (let round = 0; round < MAX_PASSES; round++) {
        this.runWatchers();
        if (!this.dirty) return;
        this.dirty = false;
        this.renderFn?.(this.state);
        if (!this.dirty) return; // the render wrote nothing: settled
      }
      throw new Error(
        "[flipbook] flush did not settle (watchers/render keep writing state)",
      );
    } finally {
      // after an exception `dirty` stays set: the next write schedules a fresh flush (no retry loop)
      this.flushing = false;
    }
  }

  private runWatchers(): void {
    for (let pass = 0; pass < MAX_PASSES; pass++) {
      let ran = false;
      for (const w of [...this.watchers]) {
        const next = w.select(this.state);
        if (w.equals(next as never, w.last as never)) continue;
        const prev = w.last;
        w.last = next;
        ran = true;
        w.run(next as never, prev as never);
      }
      if (!ran) return;
    }
    throw new Error("[flipbook] watchers did not settle");
  }
}
