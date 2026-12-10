import type { Direction, ResolvedOptions } from "./types";

/** Flip animation state (legacy `data.flip`). */
export interface FlipData {
  progress: number;
  direction: Direction | null;
  frontImage: string | null;
  backImage: string | null;
  auto: boolean;
  opacity: number;
}

/** Internal mutable state (legacy component `data`). */
export interface Data {
  viewWidth: number;
  viewHeight: number;
  imageWidth: number | null;
  imageHeight: number | null;
  displayedPages: number;
  nImageLoad: number;
  nImageLoadTrigger: number;
  imageLoadCallback: (() => void) | null;
  currentPage: number;
  firstPage: number;
  secondPage: number;
  zoomIndex: number;
  zoom: number;
  zooming: boolean;
  touchStartX: number | null;
  touchStartY: number | null;
  maxMove: number;
  activeCursor: string | null;
  hasTouchEvents: boolean;
  hasPointerEvents: boolean;
  minX: number;
  maxX: number;
  flip: FlipData;
  currentCenterOffset: number | null;
  animatingCenter: boolean;
  startScrollLeft: number;
  startScrollTop: number;
  scrollLeft: number;
  scrollTop: number;
  loadedImages: Readonly<Record<string, true>>;
  /** Internet Explorer (Trident) user agent; decided once at construction. */
  ie: boolean;
  /** Animations are skipped (the `motion` option, or the visitor's reduced-motion preference). */
  reducedMotion: boolean;
}

/** Everything the pure functions read: options and data in one flat object (like the legacy `this`). */
export type Model = ResolvedOptions & Data;

export function initialData(ie: boolean): Data {
  return {
    viewWidth: 0,
    viewHeight: 0,
    imageWidth: null,
    imageHeight: null,
    displayedPages: 1,
    nImageLoad: 0,
    nImageLoadTrigger: 0,
    imageLoadCallback: null,
    currentPage: 0,
    firstPage: 0,
    secondPage: 1,
    zoomIndex: 0,
    zoom: 1,
    zooming: false,
    touchStartX: null,
    touchStartY: null,
    maxMove: 0,
    activeCursor: null,
    hasTouchEvents: false,
    hasPointerEvents: false,
    minX: Infinity,
    maxX: -Infinity,
    flip: {
      progress: 0,
      direction: null,
      frontImage: null,
      backImage: null,
      auto: false,
      opacity: 1,
    },
    currentCenterOffset: null,
    animatingCenter: false,
    startScrollLeft: 0,
    startScrollTop: 0,
    scrollLeft: 0,
    scrollTop: 0,
    loadedImages: {},
    ie: ie,
    reducedMotion: false,
  };
}
