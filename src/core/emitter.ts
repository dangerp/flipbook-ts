export type Unsubscribe = () => void;
type Listener = (...args: never[]) => void;

/** Minimal typed event emitter. Listeners are called synchronously, in subscription order. */
export class Emitter<E extends { [K in keyof E]: unknown[] }> {
  private listeners = new Map<keyof E, Set<Listener>>();

  on<K extends keyof E>(
    name: K,
    listener: (...args: E[K]) => void,
  ): Unsubscribe {
    let set = this.listeners.get(name);
    if (!set) this.listeners.set(name, (set = new Set()));
    set.add(listener as unknown as Listener);
    return () => this.off(name, listener);
  }

  off<K extends keyof E>(name: K, listener: (...args: E[K]) => void): void {
    this.listeners.get(name)?.delete(listener as unknown as Listener);
  }

  emit<K extends keyof E>(name: K, ...args: E[K]): void {
    const set = this.listeners.get(name);
    if (!set) return;
    // iterate over a copy so listeners may unsubscribe themselves while being called
    for (const listener of [...set])
      (listener as unknown as (...a: E[K]) => void)(...args);
  }

  /** Remove every listener (used by destroy()). */
  clear(): void {
    this.listeners.clear();
  }
}
