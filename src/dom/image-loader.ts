import type { ImageLoader } from "../core/env";
import type { Model } from "../core/model";
import type { Runtime } from "../runtime/types";

/**
 * Legacy `loadImage`: until the first image defines the page size, URLs pass through; afterwards an image
 * that is not yet known to be loaded is replaced by the loading image while it loads in the background.
 * (Like the legacy code, every not-yet-loaded call starts a fresh `Image`.)
 */
export function createImageLoader(
  rt: Runtime<Model>,
  win: Window & typeof globalThis,
): ImageLoader {
  return {
    load(url) {
      const m = rt.store.get();
      if (m.imageWidth === null) return url;
      if (m.loadedImages[url]) return url;
      const img = new win.Image();
      img.onload = () => {
        rt.store.set({
          loadedImages: { ...rt.store.get().loadedImages, [url]: true },
        });
      };
      img.src = url;
      return m.loadingImage;
    },
    prefetch(url) {
      new win.Image().src = url;
    },
  };
}
