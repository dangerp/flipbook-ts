import type { Model } from "./model";
import { leftPage, pageUrl, rightPage } from "./page-model";

type M<K extends keyof Model> = Pick<Model, K>;

// `imageWidth`/`imageHeight` are null until the first image loads; the legacy arithmetic treated null as 0.

export function pageScale(
  m: M<
    "viewWidth" | "viewHeight" | "displayedPages" | "imageWidth" | "imageHeight"
  >,
): number {
  const vw = m.viewWidth / m.displayedPages;
  const xScale = vw / (m.imageWidth ?? 0);
  const yScale = m.viewHeight / (m.imageHeight ?? 0);
  const scale = xScale < yScale ? xScale : yScale;
  return scale < 1 ? scale : 1;
}

type ScaleM = Parameters<typeof pageScale>[0];

export function pageWidth(m: ScaleM): number {
  return Math.round((m.imageWidth ?? 0) * pageScale(m));
}

export function pageHeight(m: ScaleM): number {
  return Math.round((m.imageHeight ?? 0) * pageScale(m));
}

export function xMargin(m: ScaleM): number {
  return (m.viewWidth - pageWidth(m) * m.displayedPages) / 2;
}

export function yMargin(m: ScaleM): number {
  return (m.viewHeight - pageHeight(m)) / 2;
}

export function polygonWidth(m: ScaleM & M<"nPolygons" | "zoom">): string {
  let w = pageWidth(m) / m.nPolygons;
  w = Math.ceil(w + 1 / m.zoom);
  return w + "px";
}

export function polygonHeight(m: ScaleM): string {
  return pageHeight(m) + "px";
}

export function polygonBgSize(m: ScaleM): string {
  return `${pageWidth(m)}px ${pageHeight(m)}px`;
}

type PagesM = Parameters<typeof pageUrl>[0] &
  Parameters<typeof leftPage>[0] &
  Parameters<typeof rightPage>[0];

export function boundingLeft(m: ScaleM & PagesM & M<"minX">): number {
  if (m.displayedPages === 1) return xMargin(m);
  const x = pageUrl(m, leftPage(m)) ? xMargin(m) : m.viewWidth / 2;
  return x < m.minX ? x : m.minX;
}

export function boundingRight(m: ScaleM & PagesM & M<"maxX">): number {
  if (m.displayedPages === 1) return m.viewWidth - xMargin(m);
  const x = pageUrl(m, rightPage(m))
    ? m.viewWidth - xMargin(m)
    : m.viewWidth / 2;
  return x > m.maxX ? x : m.maxX;
}

type BoundsM = Parameters<typeof boundingLeft>[0] &
  Parameters<typeof boundingRight>[0];

/** Where the page content should be centered (pure; the legacy computed also snapped `currentCenterOffset`, see watchers). */
export function centerOffset(m: BoundsM & M<"centering">): number {
  return m.centering
    ? Math.round(m.viewWidth / 2 - (boundingLeft(m) + boundingRight(m)) / 2)
    : 0;
}

export function centerOffsetSmoothed(m: M<"currentCenterOffset">): number {
  return Math.round(m.currentCenterOffset ?? 0);
}

type ScrollM = BoundsM & M<"zoom" | "currentCenterOffset" | "viewHeight">;

export function scrollLeftMin(m: ScrollM): number {
  const w = (boundingRight(m) - boundingLeft(m)) * m.zoom;
  const c = (boundingLeft(m) + centerOffsetSmoothed(m)) * m.zoom;
  return w < m.viewWidth ? c - (m.viewWidth - w) / 2 : c;
}

export function scrollLeftMax(m: ScrollM): number {
  const w = (boundingRight(m) - boundingLeft(m)) * m.zoom;
  if (w < m.viewWidth)
    return (
      (boundingLeft(m) + centerOffsetSmoothed(m)) * m.zoom -
      (m.viewWidth - w) / 2
    );
  return (boundingRight(m) + centerOffsetSmoothed(m)) * m.zoom - m.viewWidth;
}

export function scrollTopMin(m: ScrollM): number {
  const h = pageHeight(m) * m.zoom;
  return h < m.viewHeight
    ? yMargin(m) * m.zoom - (m.viewHeight - h) / 2
    : yMargin(m) * m.zoom;
}

export function scrollTopMax(m: ScrollM): number {
  const h = pageHeight(m) * m.zoom;
  if (h < m.viewHeight) return yMargin(m) * m.zoom - (m.viewHeight - h) / 2;
  return (yMargin(m) + pageHeight(m)) * m.zoom - m.viewHeight;
}

export function scrollLeftLimited(m: ScrollM & M<"scrollLeft">): number {
  return Math.min(scrollLeftMax(m), Math.max(scrollLeftMin(m), m.scrollLeft));
}

export function scrollTopLimited(m: ScrollM & M<"scrollTop">): number {
  return Math.min(scrollTopMax(m), Math.max(scrollTopMin(m), m.scrollTop));
}
