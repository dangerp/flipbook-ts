import { easeInOut } from "./easing";

export interface ZoomPlan {
  start: number;
  end: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

/** Scroll target that keeps the point (fixedX, fixedY) of the viewport still while zooming start -> end. */
export function planZoom(
  start: number,
  end: number,
  startX: number,
  startY: number,
  fixedX: number,
  fixedY: number,
): ZoomPlan {
  const containerFixedX = fixedX + startX;
  const containerFixedY = fixedY + startY;
  return {
    start,
    end,
    startX,
    startY,
    endX: (containerFixedX / start) * end - fixedX,
    endY: (containerFixedY / start) * end - fixedY,
  };
}

/** Zoom/scroll values at elapsed time t (IE jumps straight to the end ratio). */
export function zoomFrame(
  plan: ZoomPlan,
  t: number,
  duration: number,
  ie: boolean,
) {
  let ratio = t / duration;
  if (ratio > 1 || ie) ratio = 1;
  ratio = easeInOut(ratio);
  return {
    zoom: plan.start + (plan.end - plan.start) * ratio,
    scrollLeft: plan.startX + (plan.endX - plan.startX) * ratio,
    scrollTop: plan.startY + (plan.endY - plan.startY) * ratio,
  };
}
