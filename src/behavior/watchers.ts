import type { Ctx } from "./ctx";
import { get, set, setFlip } from "./ctx";
import { fixFirstPage, goToPage, preloadImages } from "./page-nav";
import {
  centerOffset,
  scrollLeftLimited,
  scrollTopLimited,
} from "../core/layout";
import { polygonData } from "../core/geometry";

/**
 * The legacy component's `watch` block, as data: same triggers, same order (declaration order),
 * run before each render until nothing changes. Orders are spaced so new ones can slot in.
 */
export function registerWatchers(c: Ctx): void {
  const { rt } = c;

  // Legacy side effect of the `polygonArray` computed (the cause of the Vue 3.5 hang), made explicit:
  // the bounds/opacity of the flipping page feed back into the bounding box and the fade.
  rt.watch(
    (m) => {
      const d = polygonData(m);
      return d;
    },
    (d) => {
      if (!d.active) return;
      set(c, { minX: d.minX, maxX: d.maxX });
      setFlip(c, { opacity: d.opacity });
    },
    {
      order: 10,
      equals: (a, b) =>
        a.active === b.active &&
        a.minX === b.minX &&
        a.maxX === b.maxX &&
        a.opacity === b.opacity,
    },
  );

  rt.watch(
    (m) => m.currentPage,
    () => {
      const m = get(c);
      set(c, { firstPage: m.currentPage, secondPage: m.currentPage + 1 });
      preloadImages(c);
    },
    { order: 20 },
  );

  // The first time the image size is known, the content is centered without animation
  // (legacy: a side effect inside the `centerOffset` computed).
  rt.watch(
    (m) => m.imageWidth !== null,
    () => {
      const m = get(c);
      if (m.currentCenterOffset === null)
        set(c, { currentCenterOffset: centerOffset(m) });
    },
    { order: 30 },
  );

  rt.watch(
    (m) => centerOffset(m),
    () => {
      if (get(c).animatingCenter) return;
      const animate = (): void =>
        c.env.raf(() => {
          const m = get(c);
          const target = centerOffset(m);
          const diff = target - (m.currentCenterOffset ?? 0);
          if (Math.abs(diff) < 0.5) {
            set(c, { currentCenterOffset: target, animatingCenter: false });
          } else {
            set(c, {
              currentCenterOffset: (m.currentCenterOffset ?? 0) + diff * 0.1,
            });
            animate();
          }
        });
      set(c, { animatingCenter: true });
      animate();
    },
    { order: 40 },
  );

  const scrollTo = (axis: "scrollLeft" | "scrollTop") => (val: number) => {
    const apply = (): void => {
      const vp = c.env.viewport();
      if (vp) vp[axis] = val;
    };
    if (get(c).ie) c.env.raf(apply);
    else apply();
  };
  rt.watch((m) => scrollLeftLimited(m), scrollTo("scrollLeft"), { order: 50 });
  rt.watch((m) => scrollTopLimited(m), scrollTo("scrollTop"), { order: 60 });

  rt.watch(
    (m) => m.pages,
    (after, before) => {
      fixFirstPage(c);
      if (!before?.length && after?.length) {
        const m = get(c);
        if ((m.startPage as number) > 1 && after[0] === null)
          set(c, { currentPage: m.currentPage + 1 });
      }
    },
    { order: 70 },
  );

  rt.watch(
    (m) => m.startPage,
    (p) => goToPage(c, p),
    { order: 80 },
  );
}
