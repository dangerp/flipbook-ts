import {
  test as base,
  expect,
  type Page,
  type Locator,
  type TestInfo,
} from "@playwright/test";
import type { HarnessState, RecordedEvent, ZoomAt } from "../driver/contract";

/** The page that mounts the component and exposes `window.__harness` (see driver/contract.d.ts). */
const HARNESS_URL = "/impl/harness.html";

export type Props = Record<string, unknown>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Fixture page URLs. kind: page (400x600), hires (800x1200), wide (600x400). */
export function pages(
  n: number,
  kind: "page" | "hires" | "wide" = "page",
  opts: { query?: string } = {},
) {
  return Array.from(
    { length: n },
    (_, i) =>
      `/fixtures/pages/${kind}-${String(i + 1).padStart(2, "0")}.svg${opts.query ?? ""}`,
  );
}
/** Same as pages() but with a leading null (lone cover). */
export function pagesWithCover(
  n: number,
  kind: "page" | "hires" | "wide" = "page",
) {
  return [null, ...pages(n, kind)];
}

export class FlipbookHandle {
  private pending = 0;
  /** Set true in tests that deliberately provoke an uncaught error. */
  allowErrors = false;
  errors: string[] = [];
  readonly host: Locator;
  readonly viewport: Locator;
  readonly boundingBox: Locator;
  readonly polygons: Locator;
  readonly fixedPages: Locator;

  constructor(
    readonly page: Page,
    private info: TestInfo,
  ) {
    this.host = page.locator("#host");
    this.viewport = page.locator("#host .viewport");
    this.boundingBox = page.locator("#host .bounding-box");
    this.polygons = page.locator("#host .polygon");
    this.fixedPages = page.locator("#host img.page.fixed");
    page.on("request", () => this.pending++);
    page.on("requestfinished", () => this.pending--);
    page.on("requestfailed", () => this.pending--);
  }

  /** Load the harness with a frozen clock, size the host, mount the component. */
  async open(
    props: Props = {},
    opts: {
      width?: number;
      height?: number;
      settle?: boolean;
      userAgent?: string;
      beforeMount?: () => Promise<void>;
    } = {},
  ) {
    const { width = 800, height = 600 } = opts;
    await this.page.clock.install({ time: 0 });
    if (opts.userAgent) {
      const ua = opts.userAgent;
      await this.page.addInitScript((u) => {
        Object.defineProperty(Navigator.prototype, "userAgent", {
          get: () => u,
          configurable: true,
        });
      }, ua);
    }
    await this.page.goto(HARNESS_URL);
    // The fake clock runs in real time until paused; pause well beyond any plausible page-load time.
    await this.page.clock.pauseAt(60_000);
    await this.page.evaluate(
      ([w, h]) => {
        const host = document.getElementById("host")!;
        host.style.width = w + "px";
        host.style.height = h + "px";
      },
      [width, height],
    );
    if (opts.beforeMount) await opts.beforeMount();
    await this.page.evaluate((p) => window.__harness.mount(p), props);
    if (opts.settle !== false) await this.settle();
  }

  /** Wait (real time) until all network activity is done and the page has reacted to it. */
  async settle(timeout = 5000) {
    const t0 = Date.now();
    let stable = 0;
    while (stable < 2) {
      if (Date.now() - t0 > timeout)
        throw new Error(`settle(): ${this.pending} requests still pending`);
      await sleep(25);
      await this.tick();
      stable = this.pending === 0 ? stable + 1 : 0;
    }
    await this.tick();
  }

  /** Flush microtasks (framework re-render) without moving the fake clock. */
  async tick() {
    await this.page.evaluate(() => Promise.resolve());
  }

  /**
   * Advance the fake clock in 16ms display frames (like a real browser: microtasks, i.e. the
   * framework's re-render, run between frames), then let any newly requested images load.
   */
  async advance(ms: number, opts: { settle?: boolean; frame?: number } = {}) {
    const frame = opts.frame ?? 16;
    let left = ms;
    while (left > 0) {
      const step = Math.min(frame, left);
      await this.page.clock.runFor(step);
      await this.tick();
      left -= step;
    }
    await this.tick();
    if (opts.settle !== false) await this.settle();
  }

  setProps(p: Props) {
    return this.page
      .evaluate((x) => window.__harness.setProps(x), p)
      .then(() => this.tick());
  }
  async setSize(width: number, height: number) {
    await this.page.evaluate(
      ([w, h]) => {
        const host = document.getElementById("host")!;
        host.style.width = w + "px";
        host.style.height = h + "px";
        window.dispatchEvent(new Event("resize"));
      },
      [width, height],
    );
    await this.tick();
    await this.settle();
  }
  async unmount() {
    await this.page.evaluate(() => window.__harness.unmount());
    await this.tick();
  }
  state(): Promise<HarnessState> {
    return this.page.evaluate(() => window.__harness.state());
  }
  events(): Promise<RecordedEvent[]> {
    return this.page.evaluate(() =>
      JSON.parse(JSON.stringify(window.__harness.events)),
    );
  }
  async invoke(
    method: "flipLeft" | "flipRight" | "zoomIn" | "zoomOut",
    zoomAt?: ZoomAt,
  ) {
    await this.page.evaluate(
      ([m, z]) => window.__harness.invoke(m as "flipLeft", ...(z ? [z] : [])),
      [method, zoomAt] as const,
    );
    await this.tick();
  }
  /** Run a complete automatic flip (or zoom) and wait for it to end. */
  async flip(dir: "left" | "right", ms = 1100) {
    await this.invoke(dir === "left" ? "flipLeft" : "flipRight");
    await this.advance(ms);
  }
  now() {
    return this.page.evaluate(() => Date.now());
  }
  fixedSrcs() {
    return this.fixedPages.evaluateAll((els) =>
      els.map((e) =>
        (e.getAttribute("src") || "").replace(/^https?:\/\/[^/]+/, ""),
      ),
    );
  }

  // ---- pointer input -----------------------------------------------------------------

  /** Real mouse drag (generates pointer+mouse events). Coordinates are page == host coordinates. */
  async mouseDrag(
    from: [number, number],
    to: [number, number],
    opts: { steps?: number; release?: boolean } = {},
  ) {
    const { steps = 6, release = true } = opts;
    await this.page.mouse.move(...from);
    await this.page.mouse.down();
    for (let i = 1; i <= steps; i++) {
      await this.page.mouse.move(
        from[0] + ((to[0] - from[0]) * i) / steps,
        from[1] + ((to[1] - from[1]) * i) / steps,
      );
    }
    await this.tick();
    if (release) {
      await this.page.mouse.up();
      await this.tick();
    }
  }
  async mouseClick(x: number, y: number) {
    await this.page.mouse.move(x, y);
    await this.page.mouse.down();
    await this.page.mouse.up();
    await this.tick();
  }
}

export const test = base.extend<{ fb: FlipbookHandle }>({
  fb: async ({ page }, use, testInfo) => {
    const handle = new FlipbookHandle(page, testInfo);
    const errors = handle.errors;
    page.on("pageerror", (e) => errors.push(String(e)));
    await use(handle);
    // Any uncaught exception in the component is a failure, unless the test opted out.
    if (!handle.allowErrors)
      expect(
        [...new Set(errors)].slice(0, 3),
        `uncaught page errors (${errors.length} total)`,
      ).toEqual([]);
  },
});
export { expect };
