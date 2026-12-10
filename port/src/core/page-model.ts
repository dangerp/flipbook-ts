import type { ImageLoader } from './env'
import type { Model } from './model'

type M<K extends keyof Model> = Pick<Model, K>

/** Page URL by 0-based index (hi-res when zoomed and available), or null. */
export function pageUrl(m: M<'pages' | 'pagesHiRes' | 'zoom' | 'zooming'>, page: number, hiRes = false): string | null {
  if (hiRes && m.zoom > 1 && !m.zooming) {
    const url = m.pagesHiRes[page]
    if (url) return url
  }
  return m.pages[page] || null
}

/** A leading `null` is the lone cover and is not counted. (Strict `=== null`, like the compiled CoffeeScript.) */
export function numPages(m: M<'pages'>): number {
  return m.pages[0] === null ? m.pages.length - 1 : m.pages.length
}

/** Public 1-based page number. */
export function pageNumber(m: M<'pages' | 'currentPage'>): number {
  return m.pages[0] !== null ? m.currentPage + 1 : Math.max(1, m.currentPage)
}

export function zoomsList(m: M<'zooms'>): number[] {
  return m.zooms || [1]
}

export function canGoForward(m: M<'flip' | 'currentPage' | 'pages' | 'displayedPages'>): boolean {
  return !m.flip.direction && m.currentPage < m.pages.length - m.displayedPages
}

export function canGoBack(
  m: M<'flip' | 'currentPage' | 'displayedPages' | 'firstPage' | 'pages' | 'pagesHiRes' | 'zoom' | 'zooming'>,
): boolean {
  return (
    !m.flip.direction &&
    m.currentPage >= m.displayedPages &&
    !(m.displayedPages === 1 && !pageUrl(m, m.firstPage - 1))
  )
}

type FlipM = Parameters<typeof canGoForward>[0] & Parameters<typeof canGoBack>[0] & M<'forwardDirection'>

export function canFlipLeft(m: FlipM): boolean {
  return m.forwardDirection === 'left' ? canGoForward(m) : canGoBack(m)
}

export function canFlipRight(m: FlipM): boolean {
  return m.forwardDirection === 'right' ? canGoForward(m) : canGoBack(m)
}

export function canZoomIn(m: M<'zooming' | 'zoomIndex' | 'zooms'>): boolean {
  return !m.zooming && m.zoomIndex < zoomsList(m).length - 1
}

export function canZoomOut(m: M<'zooming' | 'zoomIndex'>): boolean {
  return !m.zooming && m.zoomIndex > 0
}

export function leftPage(m: M<'forwardDirection' | 'displayedPages' | 'firstPage' | 'secondPage'>): number {
  return m.forwardDirection === 'right' || m.displayedPages === 1 ? m.firstPage : m.secondPage
}

export function rightPage(m: M<'forwardDirection' | 'firstPage' | 'secondPage'>): number {
  return m.forwardDirection === 'left' ? m.firstPage : m.secondPage
}

type ShowM = Parameters<typeof pageUrl>[0] & Parameters<typeof leftPage>[0]

export function showLeftPage(m: ShowM): boolean {
  return !!pageUrl(m, leftPage(m))
}

export function showRightPage(m: ShowM & M<'displayedPages'>): boolean {
  return !!pageUrl(m, rightPage(m)) && m.displayedPages === 2
}

/** Page URL to display: like `pageUrl`, but not-yet-loaded images show the loading image (and start loading). */
export function pageUrlLoading(
  m: Parameters<typeof pageUrl>[0],
  images: ImageLoader,
  page: number,
  hiRes = false,
): string | null {
  const url = pageUrl(m, page, hiRes)
  // High-res image doesn't use 'loading'
  if (hiRes && m.zoom > 1 && !m.zooming) return url
  return url ? images.load(url) : url
}
