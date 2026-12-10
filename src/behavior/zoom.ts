import type { Ctx } from "./ctx";
import { get, set } from "./ctx";
import { preloadImages } from "./page-nav";
import { zoomDurationOf } from "../core/motion";
import { canZoomIn, canZoomOut, zoomsList } from "../core/page-model";
import { planZoom, zoomFrame } from "../core/zoom-math";
import type { ZoomAt } from "../core/types";

export function zoomIn(c: Ctx, at: ZoomAt | null = null): void {
  if (!canZoomIn(get(c))) return;
  const zoomIndex = get(c).zoomIndex + 1;
  set(c, { zoomIndex });
  zoomTo(c, zoomsList(get(c))[zoomIndex]!, at);
}

export function zoomOut(c: Ctx, at: ZoomAt | null = null): void {
  if (!canZoomOut(get(c))) return;
  const zoomIndex = get(c).zoomIndex - 1;
  set(c, { zoomIndex });
  zoomTo(c, zoomsList(get(c))[zoomIndex]!, at);
}

/** Cycle through the zoom levels (click / tap). */
export function zoomAt(c: Ctx, at: ZoomAt): void {
  const list = zoomsList(get(c));
  const zoomIndex = (get(c).zoomIndex + 1) % list.length;
  set(c, { zoomIndex });
  zoomTo(c, list[zoomIndex]!, at);
}

export function zoomTo(c: Ctx, zoom: number, at: ZoomAt | null = null): void {
  const vp = c.env.viewport();
  if (!vp) return;
  let fixedX: number;
  let fixedY: number;
  if (at) {
    const rect = vp.getBoundingClientRect();
    fixedX = at.pageX - rect.left;
    fixedY = at.pageY - rect.top;
  } else {
    fixedX = vp.clientWidth / 2;
    fixedY = vp.clientHeight / 2;
  }
  const plan = planZoom(
    get(c).zoom,
    zoom,
    vp.scrollLeft,
    vp.scrollTop,
    fixedX,
    fixedY,
  );

  const t0 = c.env.now();
  set(c, { zooming: true });
  c.emit("zoom-start", zoom);
  const animate = (): void =>
    c.env.raf(() => {
      const m = get(c);
      const t = c.env.now() - t0;
      const duration = zoomDurationOf(m);
      const f = zoomFrame(plan, t, duration, m.ie);
      set(c, {
        zoom: f.zoom,
        scrollLeft: f.scrollLeft,
        scrollTop: f.scrollTop,
      });
      if (t < duration) {
        animate();
      } else {
        c.emit("zoom-end", zoom);
        set(c, {
          zooming: false,
          zoom,
          scrollLeft: plan.endX,
          scrollTop: plan.endY,
        });
      }
    });
  animate();
  if (plan.end > 1) preloadImages(c, true);
}
