import { computeLighting } from "./lighting";
import { Matrix } from "./matrix";
import { memoLast } from "./memo";
import type { Model } from "./model";
import { pageWidth, xMargin, yMargin } from "./layout";

/** [key, image, lighting, backgroundPosition, transform, zIndex] */
export type Polygon = [string, string | null, string, string, string, number];

export interface PolygonData {
  /** false when no flip is running (then nothing else is meaningful) */
  active: boolean;
  polygons: Polygon[];
  minX: number;
  maxX: number;
  opacity: number;
}

type Face = "front" | "back";
type GeoM = Pick<
  Model,
  | "flip"
  | "displayedPages"
  | "forwardDirection"
  | "viewWidth"
  | "viewHeight"
  | "imageWidth"
  | "imageHeight"
  | "nPolygons"
  | "perspective"
  | "ambient"
  | "gloss"
  | "ie"
>;

const INACTIVE: PolygonData = {
  active: false,
  polygons: [],
  minX: Infinity,
  maxX: -Infinity,
  opacity: 1,
};

/** Pure: the 3D slices of one face of the flipping page (legacy `makePolygonArray`, minus its side effects). */
function makeFace(
  m: GeoM,
  face: Face,
): { polygons: Polygon[]; minX: number; maxX: number; opacity: number } {
  let progress = m.flip.progress;
  let direction = m.flip.direction!;

  if (m.displayedPages === 1 && direction !== m.forwardDirection) {
    progress = 1 - progress;
    direction = m.forwardDirection;
  }

  const opacity =
    m.displayedPages === 1 && progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1;

  const image = face === "front" ? m.flip.frontImage : m.flip.backImage;
  const pw = pageWidth(m);
  const polygonWidth = pw / m.nPolygons;
  const xm = xMargin(m);
  const ym = yMargin(m);

  let pageX = xm;
  let originRight = false;
  if (m.displayedPages === 1) {
    if (m.forwardDirection === "right") {
      if (face === "back") {
        originRight = true;
        pageX = xm - pw;
      }
    } else if (direction === "left") {
      if (face === "back") pageX = pw - xm;
      else originRight = true;
    } else if (face === "front") {
      pageX = pw - xm;
    } else {
      originRight = true;
    }
  } else if (direction === "left") {
    if (face === "back") pageX = m.viewWidth / 2;
    else originRight = true;
  } else if (face === "front") {
    pageX = m.viewWidth / 2;
  } else {
    originRight = true;
  }

  const pageMatrix = new Matrix();
  pageMatrix.translate(m.viewWidth / 2);
  pageMatrix.perspective(m.perspective);
  pageMatrix.translate(-m.viewWidth / 2);
  pageMatrix.translate(pageX, ym);

  let pageRotation = 0;
  if (progress > 0.5) pageRotation = -(progress - 0.5) * 2 * 180;
  if (direction === "left") pageRotation = -pageRotation;
  if (face === "back") pageRotation += 180;

  if (pageRotation) {
    if (originRight) pageMatrix.translate(pw);
    pageMatrix.rotateY(pageRotation);
    if (originRight) pageMatrix.translate(-pw);
  }

  let theta: number;
  if (progress < 0.5) theta = progress * 2 * Math.PI;
  else theta = (1 - (progress - 0.5) * 2) * Math.PI;
  if (theta === 0) theta = 1e-9;
  const radius = pw / theta;

  let radian = 0;
  const dRadian = theta / m.nPolygons;
  let rotate = (dRadian / 2 / Math.PI) * 180;
  let dRotate = (dRadian / Math.PI) * 180;

  if (originRight) rotate = (-theta / Math.PI) * 180 + dRotate / 2;

  if (face === "back") {
    rotate = -rotate;
    dRotate = -dRotate;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  const polygons: Polygon[] = [];
  for (let i = 0; i < m.nPolygons; i++) {
    const bgPos = `${(i / (m.nPolygons - 1)) * 100}% 0px`;

    const mx = pageMatrix.clone();
    const rad = originRight ? theta - radian : radian;
    let x = Math.sin(rad) * radius;
    if (originRight) x = pw - x;
    let z = (1 - Math.cos(rad)) * radius;
    if (face === "back") z = -z;

    mx.translate3d(x, 0, z);
    mx.rotateY(-rotate);

    const x0 = mx.transformX(0);
    const x1 = mx.transformX(polygonWidth);
    maxX = Math.max(Math.max(x0, x1), maxX);
    minX = Math.min(Math.min(x0, x1), minX);

    const lighting = computeLighting(
      pageRotation - rotate,
      dRotate,
      m.ambient,
      m.gloss,
      m.ie,
    );

    radian += dRadian;
    rotate += dRotate;
    polygons.push([
      face + i,
      image,
      lighting,
      bgPos,
      mx.toString(),
      Math.abs(Math.round(z)),
    ]);
  }
  return { polygons, minX, maxX, opacity };
}

/**
 * Both faces of the flipping page. Like the legacy code, the bounds and opacity of the *back* face
 * (computed last) are the ones that count.
 */
export const polygonData = memoLast((m: GeoM): PolygonData => {
  if (!m.flip.direction) return INACTIVE;
  const front = makeFace(m, "front");
  const back = makeFace(m, "back");
  return {
    active: true,
    polygons: front.polygons.concat(back.polygons),
    minX: back.minX,
    maxX: back.maxX,
    opacity: back.opacity,
  };
});
