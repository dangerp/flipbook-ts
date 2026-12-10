/** The component CSS (legacy: scoped SFC styles), scoped to descendants of `.flipbook` instead. */
export const CSS = `
/* The root fills its container (the legacy root was unstyled; apps sized it themselves). */
.flipbook {
  width: 100%;
  height: 100%;
}
.flipbook .announcer {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}
.flipbook {
  position: relative;
}
.flipbook .viewport {
  -webkit-overflow-scrolling: touch;
  width: 100%;
  height: 100%;
}
.flipbook .viewport.zoom {
  overflow: scroll;
}
.flipbook .viewport.zoom.drag-to-scroll {
  overflow: hidden;
}
.flipbook .flipbook-container {
  position: relative;
  width: 100%;
  height: 100%;
  transform-origin: top left;
  user-select: none;
}
.flipbook .click-to-flip {
  position: absolute;
  width: 50%;
  height: 100%;
  top: 0;
  user-select: none;
}
.flipbook .click-to-flip.left {
  left: 0;
}
.flipbook .click-to-flip.right {
  right: 0;
}
.flipbook .bounding-box {
  position: absolute;
  user-select: none;
}
.flipbook .page {
  position: absolute;
  backface-visibility: hidden;
}
.flipbook .polygon {
  position: absolute;
  top: 0;
  left: 0;
  background-repeat: no-repeat;
  backface-visibility: hidden;
  transform-origin: center left;
}
.flipbook .polygon.blank {
  background-color: #ddd;
}
.flipbook .polygon .lighting {
  width: 100%;
  height: 100%;
}
`;

const STYLE_ID = "flipbook-styles";

/** Add the stylesheet once per document. */
export function ensureStyles(doc: Document): void {
  if (doc.getElementById(STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = STYLE_ID;
  style.textContent = CSS;
  (doc.head ?? doc.documentElement).appendChild(style);
}
