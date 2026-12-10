import type { ImageLoader, InputHandlers } from "../core/env";
import { cursor, dragToScroll } from "../core/cursor";
import { polygonData } from "../core/geometry";
import {
  boundingLeft,
  boundingRight,
  centerOffsetSmoothed,
  pageHeight,
  pageWidth,
  polygonBgSize,
  polygonHeight,
  polygonWidth,
  xMargin,
  yMargin,
} from "../core/layout";
import type { Model } from "../core/model";
import {
  canFlipLeft,
  canFlipRight,
  leftPage,
  pageUrlLoading,
  rightPage,
  showLeftPage,
  showRightPage,
} from "../core/page-model";
import { setClass, setSrc, setStyle } from "./props";

export interface Renderer {
  readonly viewport: HTMLElement;
  render(m: Readonly<Model>): void;
  destroy(): void;
}

interface PolygonEl {
  el: HTMLElement;
  lighting: HTMLElement;
}

/**
 * Builds the component DOM (same structure and class names as the legacy template) and updates it
 * from a state snapshot. Imperative on purpose: a handful of elements restyled per frame.
 */
export function createRenderer(
  root: HTMLElement,
  handlers: InputHandlers,
  images: ImageLoader,
): Renderer {
  const doc = root.ownerDocument;
  const div = (cls?: string): HTMLElement => {
    const el = doc.createElement("div");
    if (cls) el.className = cls;
    return el;
  };

  const viewport = div("viewport");
  const container = div("flipbook-container");
  const clickLeft = div("click-to-flip left");
  const clickRight = div("click-to-flip right");
  const centerWrap = div();
  const polygonsWrap = div();
  const box = div("bounding-box");
  root.appendChild(viewport);
  viewport.appendChild(container);
  container.append(clickLeft, clickRight, centerWrap);
  centerWrap.append(polygonsWrap, box);

  const listen = (
    el: EventTarget,
    type: string,
    fn: (ev: never) => void,
  ): void => el.addEventListener(type, fn as EventListener);
  listen(clickLeft, "click", () => handlers.flipLeft());
  listen(clickRight, "click", () => handlers.flipRight());
  listen(viewport, "touchmove", handlers.onTouchMove);
  listen(viewport, "pointermove", handlers.onPointerMove);
  listen(viewport, "mousemove", handlers.onMouseMove);
  listen(viewport, "touchend", handlers.onTouchEnd);
  listen(viewport, "touchcancel", handlers.onTouchEnd);
  listen(viewport, "pointerup", handlers.onPointerUp);
  listen(viewport, "pointercancel", handlers.onPointerUp);
  listen(viewport, "mouseup", handlers.onMouseUp);
  listen(viewport, "wheel", handlers.onWheel);
  listen(box, "touchstart", handlers.onTouchStart);
  listen(box, "pointerdown", handlers.onPointerDown);
  listen(box, "mousedown", handlers.onMouseDown);

  let leftImg: HTMLImageElement | null = null;
  let rightImg: HTMLImageElement | null = null;
  const polygonEls = new Map<string, PolygonEl>();

  function makeImg(): HTMLImageElement {
    const img = doc.createElement("img");
    img.className = "page fixed";
    img.addEventListener("load", () => handlers.onImageLoad(img));
    return img;
  }

  function renderFixedImage(
    img: HTMLImageElement,
    m: Readonly<Model>,
    page: number,
    left: number,
  ): void {
    setStyle(img, "width", pageWidth(m) + "px");
    setStyle(img, "height", pageHeight(m) + "px");
    setStyle(img, "left", left + "px");
    setStyle(img, "top", yMargin(m) + "px");
    setSrc(img, pageUrlLoading(m, images, page, true));
  }

  function renderPolygons(m: Readonly<Model>): void {
    const polygons = polygonData(m).polygons;
    const keep = new Set<string>();
    const width = polygonWidth(m);
    const height = polygonHeight(m);
    const bgSize = polygonBgSize(m);
    let ref: ChildNode | null = polygonsWrap.firstChild;
    for (const [key, image, lighting, bgPos, transform, z] of polygons) {
      keep.add(key);
      let p = polygonEls.get(key);
      if (!p) {
        const el = div("polygon");
        const l = div("lighting");
        el.appendChild(l);
        p = { el, lighting: l };
        polygonEls.set(key, p);
      }
      if (p.el === ref) ref = ref.nextSibling;
      else polygonsWrap.insertBefore(p.el, ref);
      setClass(p.el, image ? "polygon" : "polygon blank");
      setStyle(p.el, "backgroundImage", image && `url(${images.load(image)})`);
      setStyle(p.el, "backgroundSize", bgSize);
      setStyle(p.el, "backgroundPosition", bgPos);
      setStyle(p.el, "width", width);
      setStyle(p.el, "height", height);
      setStyle(p.el, "transform", transform);
      setStyle(p.el, "zIndex", z);
      setStyle(p.lighting, "display", lighting.length ? "" : "none");
      setStyle(p.lighting, "backgroundImage", lighting);
    }
    for (const [key, p] of polygonEls) {
      if (!keep.has(key)) {
        p.el.remove();
        polygonEls.delete(key);
      }
    }
  }

  return {
    viewport,

    render(m) {
      setClass(
        viewport,
        "viewport" +
          (m.zooming || m.zoom > 1 ? " zoom" : "") +
          (dragToScroll(m) ? " drag-to-scroll" : ""),
      );
      setStyle(
        viewport,
        "cursor",
        cursor(m) === "grabbing" ? "grabbing" : "auto",
      );
      setStyle(container, "transform", `scale(${m.zoom})`);
      setStyle(clickLeft, "cursor", canFlipLeft(m) ? "pointer" : "auto");
      setStyle(clickRight, "cursor", canFlipRight(m) ? "pointer" : "auto");
      setStyle(
        centerWrap,
        "transform",
        `translateX(${centerOffsetSmoothed(m)}px)`,
      );

      if (showLeftPage(m)) {
        if (!leftImg) {
          leftImg = makeImg();
          centerWrap.insertBefore(leftImg, rightImg ?? polygonsWrap);
        }
        renderFixedImage(leftImg, m, leftPage(m), xMargin(m));
      } else if (leftImg) {
        leftImg.remove();
        leftImg = null;
      }
      if (showRightPage(m)) {
        if (!rightImg) {
          rightImg = makeImg();
          centerWrap.insertBefore(rightImg, polygonsWrap);
        }
        renderFixedImage(rightImg, m, rightPage(m), m.viewWidth / 2);
      } else if (rightImg) {
        rightImg.remove();
        rightImg = null;
      }

      setStyle(polygonsWrap, "opacity", m.flip.opacity);
      renderPolygons(m);

      setStyle(box, "left", boundingLeft(m) + "px");
      setStyle(box, "top", yMargin(m) + "px");
      setStyle(box, "width", boundingRight(m) - boundingLeft(m) + "px");
      setStyle(box, "height", pageHeight(m) + "px");
      setStyle(box, "cursor", cursor(m));
    },

    destroy() {
      viewport.remove();
    },
  };
}
