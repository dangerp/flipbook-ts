import type { Model } from "./model";

type M<K extends keyof Model> = Pick<Model, K>;

/** Whether animations should be skipped, from the `motion` option and the visitor's reduced-motion preference. */
export function isReducedMotion(
  motion: Model["motion"],
  prefersReduced: boolean,
): boolean {
  return motion === "reduced" || (motion === "auto" && prefersReduced);
}

/** Flip duration in ms; 1 ms (a jump to the end on the next frame) when motion is reduced. */
export function flipDurationOf(m: M<"flipDuration" | "reducedMotion">): number {
  return m.reducedMotion ? 1 : m.flipDuration;
}

/** Zoom duration in ms; 1 ms (a jump to the end on the next frame) when motion is reduced. */
export function zoomDurationOf(m: M<"zoomDuration" | "reducedMotion">): number {
  return m.reducedMotion ? 1 : m.zoomDuration;
}
