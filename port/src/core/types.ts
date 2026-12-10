/** Public types shared by every layer. */

export type Direction = 'left' | 'right'

/** Point to keep fixed while zooming (same shape as the legacy `zoomAt` argument: a mouse/touch event works). */
export interface ZoomAt {
  pageX: number
  pageY: number
}

/** Options; same names and defaults as the legacy component's props. */
export interface FlipbookOptions {
  /** Page image URLs. A leading `null` means the next page is shown alone as the cover. */
  pages: (string | null)[]
  /** High resolution versions, used when zoomed. */
  pagesHiRes?: string[]
  flipDuration?: number
  zoomDuration?: number
  /** Possible magnifications. `null` is equivalent to `[1]` (no zoom). */
  zooms?: number[] | null
  perspective?: number
  nPolygons?: number
  ambient?: number
  gloss?: number
  swipeMin?: number
  singlePage?: boolean
  forwardDirection?: Direction
  centering?: boolean
  startPage?: number | null
  loadingImage?: string
  clickToZoom?: boolean
  dragToFlip?: boolean
  /** `'zoom'`: wheel zooms; anything else (default `'scroll'`): wheel scrolls the zoomed page. */
  wheel?: string
}

export type ResolvedOptions = Required<FlipbookOptions>

/** The values the legacy component exposed as slot props (data part). */
export interface FlipbookState {
  /** Current page number, 1 to numPages. */
  page: number
  numPages: number
  canFlipLeft: boolean
  canFlipRight: boolean
  canZoomIn: boolean
  canZoomOut: boolean
}

/** Event name -> argument tuple. Same names and arguments as the legacy `$emit`s, plus `change`. */
export interface FlipbookEvents {
  'flip-left-start': [page: number]
  'flip-left-end': [page: number]
  'flip-right-start': [page: number]
  'flip-right-end': [page: number]
  'zoom-start': [zoom: number]
  'zoom-end': [zoom: number]
  change: [state: FlipbookState]
}
