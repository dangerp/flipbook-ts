import { initialData, type Model } from "../core/model";
import { resolveOptions } from "../core/options";
import type { FlipbookOptions } from "../core/types";

/** A model for unit tests: defaults + a laid-out 800x600 two-page book of 400x600 images, with overrides. */
export function model(
  over: Partial<Model> = {},
  opts: Partial<FlipbookOptions> = {},
): Model {
  return {
    ...resolveOptions({ pages: ["p1", "p2", "p3", "p4", "p5", "p6"], ...opts }),
    ...initialData(false),
    viewWidth: 800,
    viewHeight: 600,
    imageWidth: 400,
    imageHeight: 600,
    displayedPages: 2,
    ...over,
  };
}
