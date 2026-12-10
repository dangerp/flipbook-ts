import type { Model } from "./model";
import { canZoomIn, canZoomOut } from "./page-model";

type CursorM = Pick<
  Model,
  | "activeCursor"
  | "ie"
  | "clickToZoom"
  | "dragToFlip"
  | "zooming"
  | "zoomIndex"
  | "zooms"
>;

export function cursor(m: CursorM): string {
  if (m.activeCursor) return m.activeCursor;
  if (m.ie) return "auto";
  if (m.clickToZoom && canZoomIn(m)) return "zoom-in";
  if (m.clickToZoom && canZoomOut(m)) return "zoom-out";
  if (m.dragToFlip) return "grab";
  return "auto";
}

/** Mouse-drag scrolling only when no touch events were ever seen. */
export function dragToScroll(m: Pick<Model, "hasTouchEvents">): boolean {
  return !m.hasTouchEvents;
}
