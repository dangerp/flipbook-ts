/** Public types shared by every layer. */

export type Direction = "left" | "right";

/**
 * Point (in page coordinates) to keep fixed while zooming. A `MouseEvent`, `PointerEvent` or `Touch` can be passed
 * as is. Without it, zooming keeps the centre of the book fixed; clicks and taps zoom toward the pointer.
 */
export interface ZoomAt {
  pageX: number;
  pageY: number;
}

/** Options; same names and defaults as the original component's props. All but `pages` are optional. */
export interface FlipbookOptions {
  /**
   * Page image URLs, all with the same aspect ratio. A leading `null` means the next page is shown
   * alone as the cover.
   */
  pages: (string | null)[];
  /**
   * High resolution versions of `pages`, used when zoomed. Default `[]`.
   * Indexed exactly like `pages`: `pagesHiRes[i]` replaces `pages[i]`, so if `pages` starts with a `null`
   * cover slot, `pagesHiRes` must start with a placeholder too (`null` or `''`). A missing, `null` or
   * empty entry falls back to the normal image for that page.
   */
  pagesHiRes?: (string | null)[];
  /** Page flip animation, in milliseconds. Default `1000`. */
  flipDuration?: number;
  /** Zoom animation, in milliseconds. Default `500`. */
  zoomDuration?: number;
  /** Possible magnifications. `null` is equivalent to `[1]` (no zoom). Never pass an empty array. Default `[1, 2, 4]`. */
  zooms?: number[] | null;
  /** Distance in pixels between the screen and the viewer; higher gives less 3D effect. Default `2400`. */
  perspective?: number;
  /** Slices per page; higher is smoother but slower. Default `10`. */
  nPolygons?: number;
  /** Ambient light, 0 to 1; smaller gives more shade. Default `0.4`. */
  ambient?: number;
  /** Specular light, 0 to 1; higher is glossier. Default `0.6`. */
  gloss?: number;
  /** Pixels a pointer must move before a drag starts a flip (below it, a click stays a click). Default `3`. */
  swipeMin?: number;
  /** Force single page mode regardless of the container's shape (applied on the next resize). Default `false`. */
  singlePage?: boolean;
  /** Reading direction; `'left'` for right-to-left documents. Default `'right'`. */
  forwardDirection?: Direction;
  /** Center the cover pages. Default `true`. */
  centering?: boolean;
  /**
   * Page number (1 or more) to open; changing it later navigates. Setting it to the page already shown does
   * nothing, so it is safe to drive from a URL or router. Default `null` (the first page).
   */
  startPage?: number | null;
  /** URL of an image shown while a page loads. Default: a built-in animated SVG. */
  loadingImage?: string;
  /** Zoom in or out on click or tap. Default `true`. */
  clickToZoom?: boolean;
  /** Flip by dragging or swiping. Default `true`. */
  dragToFlip?: boolean;
  /** `'zoom'`: the wheel zooms; anything else (default `'scroll'`) scrolls the zoomed page. */
  wheel?: "zoom" | "scroll" | (string & {});
  /**
   * Animations. `'auto'` (default) follows the visitor's `prefers-reduced-motion` setting: with "reduce" flips and
   * zooms jump to their end state instead of animating. `'full'` always animates, `'reduced'` never does.
   * Dragging a page still follows the pointer.
   */
  motion?: "auto" | "full" | "reduced";
  /** Accessible name of the book (an `aria-label` on a `region`). Default `'Book'`. */
  label?: string;
  /**
   * Keyboard control, off by default. When true the book can be focused (Tab) and handles the arrow keys (flip),
   * `+` / `=` and `-` (zoom). Keys with Ctrl/Alt/Meta and keys typed into form fields are ignored.
   */
  keyboard?: boolean;
}

export type ResolvedOptions = Required<FlipbookOptions>;

/** The values the legacy component exposed as slot props (data part). */
export interface FlipbookState {
  /** Current page number, 1 to numPages. */
  page: number;
  numPages: number;
  canFlipLeft: boolean;
  canFlipRight: boolean;
  canZoomIn: boolean;
  canZoomOut: boolean;
}

/** Event name -> argument tuple. Same names and arguments as the legacy `$emit`s, plus `change`. */
export interface FlipbookEvents {
  "flip-left-start": [page: number];
  "flip-left-end": [page: number];
  "flip-right-start": [page: number];
  "flip-right-end": [page: number];
  "zoom-start": [zoom: number];
  "zoom-end": [zoom: number];
  change: [state: FlipbookState];
}
