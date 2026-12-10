import { createInputHandlers } from "../behavior/input";
import { flipLeft, flipRight } from "../behavior/flip";
import { onResize, goToPage } from "../behavior/page-nav";
import { registerWatchers } from "../behavior/watchers";
import { zoomIn, zoomOut } from "../behavior/zoom";
import type { Ctx } from "../behavior/ctx";
import { Emitter, type Unsubscribe } from "../core/emitter";
import { initialData, type Model } from "../core/model";
import { isReducedMotion } from "../core/motion";
import {
  resolveOptions,
  resolvePartial,
  validateOptions,
} from "../core/options";
import {
  canFlipLeft,
  canFlipRight,
  canZoomIn,
  canZoomOut,
  numPages,
  pageNumber,
  pagesLabel,
  zoomsList,
} from "../core/page-model";
import type {
  FlipbookEvents,
  FlipbookOptions,
  FlipbookState,
  ZoomAt,
} from "../core/types";
import { createImageLoader } from "../dom/image-loader";
import { createRenderer, type Renderer } from "../dom/renderer";
import { setLabel, setupAccessibility, type Announcer } from "../dom/a11y";
import { handleKey } from "../dom/keyboard";
import { watchSize } from "../dom/size-watch";
import { ensureStyles } from "../dom/styles";
import { MicrotaskRuntime } from "../runtime/scheduler";

function stateOf(m: Readonly<Model>): FlipbookState {
  return {
    page: pageNumber(m),
    numPages: numPages(m),
    canFlipLeft: canFlipLeft(m),
    canFlipRight: canFlipRight(m),
    canZoomIn: canZoomIn(m),
    canZoomOut: canZoomOut(m),
  };
}

/**
 * Framework-free flipbook. Create it inside a sized container element:
 * `new Flipbook(el, { pages: [...] })`. The container's size is the book's size.
 */
export class Flipbook {
  /** The element this instance created inside the container. */
  readonly root: HTMLElement;
  private readonly rt: MicrotaskRuntime<Model>;
  private readonly emitter = new Emitter<FlipbookEvents>();
  private readonly ctx: Ctx;
  private readonly renderer: Renderer;
  private readonly win: Window & typeof globalThis;
  private readonly onWindowResize: () => void;
  private readonly onKeyDown: (ev: KeyboardEvent) => void;
  private readonly stopWatchingSize: () => void;
  private readonly stopFollowingMotion: () => void;
  private readonly applyMotion: () => void;
  private readonly announcer: Announcer;
  private warnedEmpty = false;
  private destroyed = false;

  constructor(container: HTMLElement, options: FlipbookOptions) {
    for (const problem of validateOptions(options))
      console.warn(`[flipbook] ${problem}`);
    const doc = container.ownerDocument;
    const win = doc.defaultView as Window & typeof globalThis;
    this.win = win;
    ensureStyles(doc);

    const ie =
      typeof navigator !== "undefined" && /Trident/.test(navigator.userAgent);
    const rt = (this.rt = new MicrotaskRuntime<Model>({
      ...resolveOptions(options),
      ...initialData(ie),
    }));

    this.root = doc.createElement("div");
    this.root.className = "flipbook";
    container.appendChild(this.root);

    const images = createImageLoader(rt, win);
    let renderer: Renderer | null = null;
    const ctx: Ctx = {
      rt,
      emit: (name, ...args) => this.emitter.emit(name, ...args),
      env: {
        now: () => Date.now(),
        raf: (cb) =>
          win.requestAnimationFrame(() => {
            if (!this.destroyed) cb();
          }),
        viewport: () => renderer?.viewport ?? null,
        images,
      },
    };
    this.ctx = ctx;
    const handlers = createInputHandlers(ctx);
    this.renderer = renderer = createRenderer(this.root, handlers, images);
    rt.onFlush((m) => this.renderer.render(m));
    registerWatchers(ctx);
    rt.watch(
      (m) => Object.values(stateOf(m)).join(),
      () => this.emitter.emit("change", this.state),
      { order: 1000 },
    );

    // legacy order: first render, then `mounted`
    this.renderer.render(rt.store.get());
    // Accessibility: name and role, a live region for page changes, optional keyboard control.
    this.announcer = setupAccessibility(this.root, rt.store.get().label);
    let announced: string | null = null;
    rt.watch(
      (m) => (m.flip.direction ? null : pagesLabel(m)),
      (text) => {
        if (text !== null && text !== announced) {
          announced = text;
          this.announcer.announce(text);
        }
      },
      { order: 1001 },
    );
    rt.watch(
      (m) => m.label,
      (label) => setLabel(this.root, label),
      { order: 1002 },
    );
    const syncKeyboard = (on: boolean): void => {
      if (on) this.root.setAttribute("tabindex", "0");
      else this.root.removeAttribute("tabindex");
    };
    syncKeyboard(rt.store.get().keyboard);
    rt.watch((m) => m.keyboard, syncKeyboard, { order: 1003 });
    this.onKeyDown = (ev) => {
      if (!this.rt.store.get().keyboard) return;
      const used = handleKey(ev, {
        flipLeft: () => this.flipLeft(),
        flipRight: () => this.flipRight(),
        zoomIn: () => this.zoomIn(),
        zoomOut: () => this.zoomOut(),
      });
      if (used) ev.preventDefault();
    };
    this.root.addEventListener("keydown", this.onKeyDown);

    // Reduced motion: the `motion` option, and the visitor's preference when it is 'auto'.
    const query =
      typeof win.matchMedia === "function"
        ? win.matchMedia("(prefers-reduced-motion: reduce)")
        : null;
    this.applyMotion = () =>
      rt.store.set({
        reducedMotion: isReducedMotion(
          rt.store.get().motion,
          query?.matches ?? false,
        ),
      });
    query?.addEventListener?.("change", this.applyMotion);
    this.stopFollowingMotion = () =>
      query?.removeEventListener?.("change", this.applyMotion);
    rt.watch(
      (m) => m.motion,
      () => this.applyMotion(),
      { order: 1004 },
    );
    this.applyMotion();

    this.onWindowResize = () => this.measure();
    win.addEventListener("resize", this.onWindowResize, { passive: true });
    // Container size changes that are not window resizes (CSS, layout, sidebars). Only acts when the size differs
    // from what the model already has, so the initial observation and no-op notifications do nothing.
    this.stopWatchingSize = watchSize(container, win, () => {
      const vp = this.renderer.viewport;
      const m = this.rt.store.get();
      if (vp.clientWidth !== m.viewWidth || vp.clientHeight !== m.viewHeight)
        this.measure();
    });
    this.measure();
    rt.store.set({ zoom: zoomsList(rt.store.get())[0]! });
    goToPage(ctx, rt.store.get().startPage);
    announced = pagesLabel(rt.store.get()); // the initial page is not announced
  }

  /** Current page, page count and what is possible now (the legacy slot props that are values). */
  get state(): FlipbookState {
    return stateOf(this.rt.store.get());
  }

  /** Change options after creation, like re-rendering with new props. `undefined` restores a default. */
  setOptions(partial: Partial<FlipbookOptions>): void {
    for (const problem of validateOptions(partial, { required: false }))
      console.warn(`[flipbook] ${problem}`);
    this.rt.store.set(resolvePartial(partial));
  }

  on<K extends keyof FlipbookEvents>(
    name: K,
    listener: (...args: FlipbookEvents[K]) => void,
  ): Unsubscribe {
    return this.emitter.on(name, listener);
  }

  flipLeft(): void {
    flipLeft(this.ctx);
  }
  flipRight(): void {
    flipRight(this.ctx);
  }
  /** Next magnification in `zooms`. Keeps `at` fixed (a mouse event works), or the centre of the book without it. */
  zoomIn(at?: ZoomAt): void {
    zoomIn(this.ctx, at ?? null);
  }
  zoomOut(at?: ZoomAt): void {
    zoomOut(this.ctx, at ?? null);
  }

  /** Re-measure the container. Normally not needed: window resizes and container size changes are noticed. */
  resize(): void {
    this.measure();
  }

  private measure(): void {
    onResize(this.ctx);
    const { clientWidth: w, clientHeight: h } = this.renderer.viewport;
    if (w > 0 && h > 0) {
      this.warnedEmpty = false;
    } else if (!this.warnedEmpty) {
      this.warnedEmpty = true;
      console.warn(
        `[flipbook] the container is ${w}x${h}px, so nothing can be shown. Give it a width and a height: ` +
          "the book fills its container (it is measured again when the container changes size).",
      );
    }
  }

  /** Remove the DOM and listeners; pending animations stop. The instance is unusable afterwards. */
  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    this.win.removeEventListener("resize", this.onWindowResize);
    this.stopWatchingSize();
    this.stopFollowingMotion();
    this.root.removeEventListener("keydown", this.onKeyDown);
    this.rt.destroy();
    this.emitter.clear();
    this.renderer.destroy();
    this.root.remove();
  }
}
