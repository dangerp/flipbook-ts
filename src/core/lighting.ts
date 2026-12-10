const LIGHTING_POINTS = [-0.5, -0.25, 0, 0.25, 0.5];
const DEG = 30;
const POW = 200;

/** CSS gradients shading one polygon: diffuse (dark) and specular (gloss) layers, joined by a comma. */
export function computeLighting(
  rot: number,
  dRotate: number,
  ambient: number,
  gloss: number,
  ie: boolean,
): string {
  const gradients: string[] = [];
  if (ambient < 1) {
    const blackness = 1 - ambient;
    const d = LIGHTING_POINTS.map(
      (p) => (1 - Math.cos(((rot - dRotate * p) / 180) * Math.PI)) * blackness,
    );
    gradients.push(
      `linear-gradient(to right, rgba(0, 0, 0, ${d[0]}), rgba(0, 0, 0, ${d[1]}) 25%, rgba(0, 0, 0, ${d[2]}) 50%, rgba(0, 0, 0, ${d[3]}) 75%, rgba(0, 0, 0, ${d[4]}))`,
    );
  }
  if (gloss > 0 && !ie) {
    const s = LIGHTING_POINTS.map((p) =>
      Math.max(
        Math.cos(((rot + DEG - dRotate * p) / 180) * Math.PI) ** POW,
        Math.cos(((rot - DEG - dRotate * p) / 180) * Math.PI) ** POW,
      ),
    );
    gradients.push(
      `linear-gradient(to right, rgba(255, 255, 255, ${s[0]! * gloss}), rgba(255, 255, 255, ${s[1]! * gloss}) 25%, rgba(255, 255, 255, ${s[2]! * gloss}) 50%, rgba(255, 255, 255, ${s[3]! * gloss}) 75%, rgba(255, 255, 255, ${s[4]! * gloss}))`,
    );
  }
  return gradients.join(",");
}
