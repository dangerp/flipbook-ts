import type { Ctx } from "./ctx";
import { get, set } from "./ctx";
import { centerOffset } from "../core/layout";
import { pageNumber, pageUrl, pageUrlLoading } from "../core/page-model";

/** window resize / mount: measure the viewport and decide one or two pages. */
export function onResize(c: Ctx): void {
  const vp = c.env.viewport();
  if (!vp) return;
  const m = get(c);
  const viewWidth = vp.clientWidth;
  const viewHeight = vp.clientHeight;
  const displayedPages = viewWidth > viewHeight && !m.singlePage ? 2 : 1;
  set(c, {
    viewWidth,
    viewHeight,
    displayedPages,
    ...(displayedPages === 2 ? { currentPage: m.currentPage & ~1 } : {}),
  });
  fixFirstPage(c);
  set(c, { minX: Infinity, maxX: -Infinity });
}

/** Single page mode skips a leading null cover. */
export function fixFirstPage(c: Ctx): void {
  const m = get(c);
  if (
    m.displayedPages === 1 &&
    m.currentPage === 0 &&
    m.pages.length &&
    !pageUrl(m, 0)
  ) {
    set(c, { currentPage: m.currentPage + 1 });
  }
}

export function goToPage(c: Ctx, p: number | null): void {
  const m = get(c);
  if (p === null || p === pageNumber(m)) return;
  let currentPage: number;
  if (m.pages[0] === null) {
    currentPage = m.displayedPages === 2 && p === 1 ? 0 : p;
  } else {
    currentPage = p - 1;
  }
  set(c, { currentPage, minX: Infinity, maxX: -Infinity });
  // like the legacy code: read right now, i.e. before the currentPage watcher updates first/secondPage
  set(c, { currentCenterOffset: centerOffset(get(c)) });
}

/** Warm the cache around the current page (and hi-res of the visible pages when zooming in). */
export function preloadImages(c: Ctx, hiRes = false): void {
  const m = get(c);
  for (let i = m.currentPage - 3; i <= m.currentPage + 3; i++)
    pageUrlLoading(m, c.env.images, i);
  if (hiRes) {
    for (let i = m.currentPage; i < m.currentPage + m.displayedPages; i++) {
      const src = m.pagesHiRes[i];
      if (src) c.env.images.prefetch(src);
    }
  }
}
