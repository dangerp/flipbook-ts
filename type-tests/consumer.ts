// Type-checks the published surface the way an application would use it (against dist/, not src/).
import {
  Flipbook,
  type FlipbookOptions,
  type FlipbookState,
} from "../dist/index";

const options: FlipbookOptions = {
  pages: ["a.jpg", "b.jpg"],
  zooms: [1, 2],
  forwardDirection: "left",
};
const el = document.createElement("div");
const book = new Flipbook(el, options);
const state: FlipbookState = book.state;
const off = book.on("flip-right-end", (page: number) => void page);
book.on("change", (s) => void s.canFlipLeft);
book.setOptions({ startPage: 2, zooms: null });
book.zoomIn({ pageX: 1, pageY: 2 });
book.flipLeft();
off();
book.destroy();
void state;
// @ts-expect-error unknown event names are rejected
book.on("flip-up", () => undefined);
// a leading null cover slot is allowed in pagesHiRes, like in pages
void new Flipbook(el, {
  pages: [null, "a.jpg", "b.jpg"],
  pagesHiRes: [null, "a-hi.jpg", ""],
});
