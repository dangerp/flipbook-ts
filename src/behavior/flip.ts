import type { Ctx } from "./ctx";
import { get, set, setFlip } from "./ctx";
import { preloadImages } from "./page-nav";
import { easeInOut } from "../core/easing";
import { flipDurationOf } from "../core/motion";
import {
  canFlipLeft,
  canFlipRight,
  pageNumber,
  pageUrl,
} from "../core/page-model";
import type { Direction } from "../core/types";

export function flipLeft(c: Ctx): void {
  if (!canFlipLeft(get(c))) return;
  flipStart(c, "left", true);
}

export function flipRight(c: Ctx): void {
  if (!canFlipRight(get(c))) return;
  flipStart(c, "right", true);
}

export function flipStart(c: Ctx, direction: Direction, auto: boolean): void {
  const m = get(c);
  let frontImage: string | null;
  let backImage: string | null;
  if (direction !== m.forwardDirection) {
    if (m.displayedPages === 1) {
      frontImage = pageUrl(m, m.currentPage - 1);
      backImage = null;
    } else {
      frontImage = pageUrl(m, m.firstPage);
      backImage = pageUrl(m, m.currentPage - m.displayedPages + 1);
    }
  } else if (m.displayedPages === 1) {
    frontImage = pageUrl(m, m.currentPage);
    backImage = null;
  } else {
    frontImage = pageUrl(m, m.secondPage);
    backImage = pageUrl(m, m.currentPage + m.displayedPages);
  }
  setFlip(c, { frontImage, backImage, direction, progress: 0 });

  c.env.raf(() =>
    c.env.raf(() => {
      const s = get(c);
      if (s.flip.direction !== s.forwardDirection) {
        if (s.displayedPages === 2)
          set(c, { firstPage: s.currentPage - s.displayedPages });
      } else if (s.displayedPages === 1) {
        set(c, { firstPage: s.currentPage + s.displayedPages });
      } else {
        set(c, { secondPage: s.currentPage + 1 + s.displayedPages });
      }
      if (auto) flipAuto(c, true);
    }),
  );
}

export function flipAuto(c: Ctx, ease: boolean): void {
  const t0 = c.env.now();
  const m0 = get(c);
  const duration = flipDurationOf(m0) * (1 - m0.flip.progress);
  const startRatio = m0.flip.progress;
  setFlip(c, { auto: true });
  c.emit(`flip-${m0.flip.direction!}-start`, pageNumber(get(c)));
  const animate = (): void =>
    c.env.raf(() => {
      const t = c.env.now() - t0;
      let ratio = startRatio + t / duration;
      if (ratio > 1) ratio = 1;
      setFlip(c, { progress: ease ? easeInOut(ratio) : ratio });
      if (ratio < 1) {
        animate();
        return;
      }
      const m = get(c);
      const direction = m.flip.direction!;
      set(c, {
        currentPage:
          direction !== m.forwardDirection
            ? m.currentPage - m.displayedPages
            : m.currentPage + m.displayedPages,
      });
      c.emit(`flip-${direction}-end`, pageNumber(get(c)));
      const s = get(c);
      if (s.displayedPages === 1 && s.flip.direction === s.forwardDirection) {
        setFlip(c, { direction: null });
      } else {
        onImageLoad(c, 1, () => setFlip(c, { direction: null }));
      }
      setFlip(c, { auto: false });
    });
  animate();
}

export function flipRevert(c: Ctx): void {
  const t0 = c.env.now();
  const m0 = get(c);
  const duration = flipDurationOf(m0) * m0.flip.progress;
  const startRatio = m0.flip.progress;
  setFlip(c, { auto: true });
  const animate = (): void =>
    c.env.raf(() => {
      const t = c.env.now() - t0;
      let ratio = startRatio - (startRatio * t) / duration;
      if (ratio < 0) ratio = 0;
      setFlip(c, { progress: ratio });
      if (ratio > 0) {
        animate();
        return;
      }
      const m = get(c);
      set(c, { firstPage: m.currentPage, secondPage: m.currentPage + 1 });
      if (m.displayedPages === 1 && m.flip.direction !== m.forwardDirection) {
        setFlip(c, { direction: null });
      } else {
        onImageLoad(c, 1, () => setFlip(c, { direction: null }));
      }
      setFlip(c, { auto: false });
    });
  animate();
}

/** Run `cb` once `trigger` more fixed page images have loaded. */
export function onImageLoad(c: Ctx, trigger: number, cb: () => void): void {
  set(c, { nImageLoad: 0, nImageLoadTrigger: trigger, imageLoadCallback: cb });
}

/** A fixed page <img> loaded: the first one defines the page size. */
export function didLoadImage(
  c: Ctx,
  img: { naturalWidth: number; naturalHeight: number },
): void {
  if (get(c).imageWidth === null) {
    set(c, { imageWidth: img.naturalWidth, imageHeight: img.naturalHeight });
    preloadImages(c);
  }
  const m = get(c);
  if (!m.imageLoadCallback) return;
  const n = m.nImageLoad + 1;
  set(c, { nImageLoad: n });
  if (n >= m.nImageLoadTrigger) {
    const cb = m.imageLoadCallback;
    cb();
    set(c, { imageLoadCallback: null });
  }
}
