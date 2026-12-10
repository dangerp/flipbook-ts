/**
 * The seam behind which the state/scheduling strategy can be swapped (microtask scheduler today,
 * possibly signals later). Everything above this layer depends on these interfaces only.
 * `runtime/contract.ts` defines (as executable tests) what an implementation must do.
 */
export interface Store<S> {
  /** Current snapshot. Writes are visible here immediately; a new object is returned after every write. */
  get(): Readonly<S>;
  /** Merge a patch. Watchers and render are deferred to the next flush. */
  set(patch: Partial<S>): void;
}

export interface WatchOptions<V> {
  /** Ascending order of execution within a flush (default 0; ties keep registration order). */
  order?: number;
  /** Change detection (default `Object.is`). */
  equals?: (a: V, b: V) => boolean;
}

export interface Runtime<S> {
  readonly store: Store<S>;
  /**
   * Declarative watcher: during a flush, when `select(state)` differs from its value at the previous
   * check, call `run(next, prev)`. Watchers are checked in order, repeatedly, until a full pass runs none
   * (so a watcher may write state that other watchers react to). The initial value is read at registration,
   * so nothing fires for the initial state.
   */
  watch<V>(
    select: (s: Readonly<S>) => V,
    run: (next: V, prev: V) => void,
    opts?: WatchOptions<V>,
  ): void;
  /** The single render callback: at most once per flush, after watchers settled, only if state was written. */
  onFlush(render: (s: Readonly<S>) => void): void;
  /** Run the pending flush right now (no-op when nothing is pending). */
  flushSync(): void;
  /** Cancel anything scheduled; later writes are applied but never flushed. */
  destroy(): void;
}
