/**
 * The seam behind which the state/scheduling strategy can be swapped (microtask scheduler today,
 * possibly signals later). Everything above this layer depends on these interfaces only.
 * A runtime contract test suite (runtime/contract.ts, Phase 2) defines what an implementation must do.
 */
export interface Store<S> {
  get(): Readonly<S>
  /** Merge a patch. Observable effects (watchers, render) are deferred to the next flush. */
  set(patch: Partial<S>): void
  /** Group several writes; same observable behavior as separate writes, kept for readability/perf. */
  batch(fn: () => void): void
}

export interface Runtime<S> {
  readonly store: Store<S>
  /**
   * Declarative watcher: after a flush in which `select(state)` changed, call `run(next, prev)`.
   * Watchers run in ascending `order` (then registration order), repeatedly until nothing changes,
   * and always before the render of that flush.
   */
  watch<V>(select: (s: Readonly<S>) => V, run: (next: V, prev: V) => void, opts?: { order?: number }): void
  /** Register the single render callback; called at most once per flush, after watchers settled. */
  onFlush(render: (s: Readonly<S>) => void): void
  /** Run the pending flush now (used by tests and destroy()). */
  flushSync(): void
  /** Cancel anything scheduled and release references. */
  destroy(): void
}
