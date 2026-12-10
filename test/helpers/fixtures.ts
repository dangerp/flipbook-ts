import { test as base, expect, type Page, type Locator, type TestInfo } from '@playwright/test'
import { join } from 'node:path'
import type { HarnessState, RecordedEvent, ZoomAt } from '../driver/contract'
import { collectSnapshot } from './snapshot'
import { DEFAULT_TOLERANCE, diff, readGolden, writeGolden, type ToleranceSpec } from './compare'

export type Impl = 'legacy-vue3' | 'legacy-vue2' | 'port' | 'custom'

const HARNESS_URL: Record<Impl, string> = {
  'legacy-vue3': '/impl/legacy-vue/vue3.html',
  'legacy-vue2': '/impl/legacy-vue/vue2.html',
  port: '/impl/port/index.html',
  // IMPL=custom HARNESS_URL=/extra/my-harness.html FLIPBOOK_EXTRA_ROOT=<dir> bin/test
  custom: process.env.HARNESS_URL || '/extra/index.html',
}

export type Props = Record<string, unknown>
export type Snapshot = ReturnType<typeof collectSnapshot>

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')

/** Fixture page URLs. kind: page (400x600), hires (800x1200), wide (600x400). */
export function pages(n: number, kind: 'page' | 'hires' | 'wide' = 'page', opts: { query?: string } = {}) {
  return Array.from({ length: n }, (_, i) => `/fixtures/pages/${kind}-${String(i + 1).padStart(2, '0')}.svg${opts.query ?? ''}`)
}
/** Same as pages() but with a leading null (lone cover). */
export function pagesWithCover(n: number, kind: 'page' | 'hires' | 'wide' = 'page') {
  return [null, ...pages(n, kind)]
}

export class FlipbookHandle {
  private pending = 0
  /** Set true in tests that deliberately provoke an uncaught error. */
  allowErrors = false
  errors: string[] = []
  readonly host: Locator
  readonly viewport: Locator
  readonly boundingBox: Locator
  readonly polygons: Locator
  readonly fixedPages: Locator

  constructor(
    readonly page: Page,
    readonly impl: Impl,
    private info: TestInfo,
  ) {
    this.host = page.locator('#host')
    this.viewport = page.locator('#host .viewport')
    this.boundingBox = page.locator('#host .bounding-box')
    this.polygons = page.locator('#host .polygon')
    this.fixedPages = page.locator('#host img.page.fixed')
    page.on('request', () => this.pending++)
    page.on('requestfinished', () => this.pending--)
    page.on('requestfailed', () => this.pending--)
  }

  /** Load the harness with a frozen clock, size the host, mount the component. */
  async open(props: Props = {}, opts: { width?: number; height?: number; settle?: boolean; userAgent?: string; beforeMount?: () => Promise<void> } = {}) {
    const { width = 800, height = 600 } = opts
    await this.page.clock.install({ time: 0 })
    if (opts.userAgent) {
      const ua = opts.userAgent
      await this.page.addInitScript((u) => {
        Object.defineProperty(Navigator.prototype, 'userAgent', { get: () => u, configurable: true })
      }, ua)
    }
    await this.page.goto(HARNESS_URL[this.impl])
    // The fake clock runs in real time until paused; pause well beyond any plausible page-load time.
    await this.page.clock.pauseAt(60_000)
    await this.page.evaluate(([w, h]) => {
      const host = document.getElementById('host')!
      host.style.width = w + 'px'
      host.style.height = h + 'px'
    }, [width, height])
    if (opts.beforeMount) await opts.beforeMount()
    await this.page.evaluate((p) => window.__harness.mount(p), props)
    if (opts.settle !== false) await this.settle()
  }

  /** Wait (real time) until all network activity is done and the page has reacted to it. */
  async settle(timeout = 5000) {
    const t0 = Date.now()
    let stable = 0
    while (stable < 2) {
      if (Date.now() - t0 > timeout) throw new Error(`settle(): ${this.pending} requests still pending`)
      await sleep(25)
      await this.tick()
      stable = this.pending === 0 ? stable + 1 : 0
    }
    await this.tick()
  }

  /** Flush microtasks (framework re-render) without moving the fake clock. */
  async tick() {
    await this.page.evaluate(() => Promise.resolve())
  }

  /**
   * Advance the fake clock in 16ms display frames (like a real browser: microtasks, i.e. the
   * framework's re-render, run between frames), then let any newly requested images load.
   */
  async advance(ms: number, opts: { settle?: boolean; frame?: number } = {}) {
    const frame = opts.frame ?? 16
    let left = ms
    while (left > 0) {
      const step = Math.min(frame, left)
      await this.page.clock.runFor(step)
      await this.tick()
      left -= step
    }
    await this.tick()
    if (opts.settle !== false) await this.settle()
  }

  setProps(p: Props) {
    return this.page.evaluate((x) => window.__harness.setProps(x), p).then(() => this.tick())
  }
  async setSize(width: number, height: number) {
    await this.page.evaluate(([w, h]) => {
      const host = document.getElementById('host')!
      host.style.width = w + 'px'
      host.style.height = h + 'px'
      window.dispatchEvent(new Event('resize'))
    }, [width, height])
    await this.tick()
    await this.settle()
  }
  async unmount() {
    await this.page.evaluate(() => window.__harness.unmount())
    await this.tick()
  }
  state(): Promise<HarnessState> {
    return this.page.evaluate(() => window.__harness.state())
  }
  events(): Promise<RecordedEvent[]> {
    return this.page.evaluate(() => JSON.parse(JSON.stringify(window.__harness.events)))
  }
  async invoke(method: 'flipLeft' | 'flipRight' | 'zoomIn' | 'zoomOut', zoomAt?: ZoomAt) {
    await this.page.evaluate(([m, z]) => window.__harness.invoke(m as 'flipLeft', ...(z ? [z] : [])), [method, zoomAt] as const)
    await this.tick()
  }
  /** Run a complete automatic flip (or zoom) and wait for it to end. */
  async flip(dir: 'left' | 'right', ms = 1100) {
    await this.invoke(dir === 'left' ? 'flipLeft' : 'flipRight')
    await this.advance(ms)
  }
  now() {
    return this.page.evaluate(() => Date.now())
  }
  snapshot(): Promise<Snapshot> {
    return this.page.evaluate(collectSnapshot)
  }
  /** Real DOM query helpers */
  cursor() {
    return this.boundingBox.evaluate((e) => (e as HTMLElement).style.cursor)
  }
  viewportCursor() {
    return this.viewport.evaluate((e) => (e as HTMLElement).style.cursor)
  }
  classes(sel: string) {
    return this.page.locator(sel).first().evaluate((e) => Array.from(e.classList))
  }
  fixedSrcs() {
    return this.fixedPages.evaluateAll((els) => els.map((e) => (e.getAttribute('src') || '').replace(/^https?:\/\/[^/]+/, '')))
  }
  /** Distinct polygon background URLs, in DOM order. */
  polygonImages() {
    return this.polygons.evaluateAll((els) =>
      els.map((e) => ((e as HTMLElement).style.backgroundImage.match(/url\("?(.*?)"?\)/)?.[1] ?? '').replace(/^https?:\/\/[^/]+/, '')),
    )
  }

  // ---- pointer input -----------------------------------------------------------------

  /** Real mouse drag (generates pointer+mouse events). Coordinates are page == host coordinates. */
  async mouseDrag(from: [number, number], to: [number, number], opts: { steps?: number; release?: boolean } = {}) {
    const { steps = 6, release = true } = opts
    await this.page.mouse.move(...from)
    await this.page.mouse.down()
    for (let i = 1; i <= steps; i++) {
      await this.page.mouse.move(from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps)
    }
    await this.tick()
    if (release) {
      await this.page.mouse.up()
      await this.tick()
    }
  }
  async mouseClick(x: number, y: number) {
    await this.page.mouse.move(x, y)
    await this.page.mouse.down()
    await this.page.mouse.up()
    await this.tick()
  }

  /**
   * Synthetic low-level events, for exercising the touch / legacy-mouse code paths that real
   * desktop input cannot reach. `target` selects where the event is dispatched.
   */
  async dispatchTouch(type: 'touchstart' | 'touchmove' | 'touchend' | 'touchcancel', x: number, y: number, target = '.bounding-box'): Promise<boolean> {
    const prevented = await this.page.evaluate(
      ([type, x, y, target]) => {
        const el = document.querySelector(`#host ${target}`)!
        const touch = new Touch({ identifier: 1, target: el, clientX: x as number, clientY: y as number, pageX: x as number, pageY: y as number, screenX: x as number, screenY: y as number })
        const ended = type === 'touchend' || type === 'touchcancel'
        return !el.dispatchEvent(
          new TouchEvent(type as string, {
            bubbles: true,
            cancelable: true,
            touches: ended ? [] : [touch],
            targetTouches: ended ? [] : [touch],
            changedTouches: [touch],
          }),
        )
      },
      [type, x, y, target] as const,
    )
    await this.tick()
    return prevented
  }
  /** Synthetic wheel event on the viewport. Returns true if the component called preventDefault(). */
  async dispatchWheel(deltaX: number, deltaY: number, x = 400, y = 300): Promise<boolean> {
    const prevented = await this.page.evaluate(
      ([dx, dy, x, y]) => {
        const el = document.querySelector('#host .viewport')!
        return !el.dispatchEvent(new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: dx, deltaY: dy, clientX: x, clientY: y }))
      },
      [deltaX, deltaY, x, y] as const,
    )
    await this.tick()
    return prevented
  }
  async dispatchMouse(type: 'mousedown' | 'mousemove' | 'mouseup', x: number, y: number, opts: { button?: number; target?: string } = {}) {
    const { button = 0, target = '.bounding-box' } = opts
    await this.page.evaluate(
      ([type, x, y, button, target]) => {
        const el = document.querySelector(`#host ${target}`)!
        el.dispatchEvent(new MouseEvent(type as string, { bubbles: true, cancelable: true, clientX: x as number, clientY: y as number, button: button as number, buttons: type === 'mouseup' ? 0 : 1 }))
      },
      [type, x, y, button, target] as const,
    )
    await this.tick()
  }
  async dispatchPointer(type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel', x: number, y: number, opts: { button?: number; target?: string } = {}) {
    const { button = 0, target = '.bounding-box' } = opts
    await this.page.evaluate(
      ([type, x, y, button, target]) => {
        const el = document.querySelector(`#host ${target}`)!
        el.dispatchEvent(new PointerEvent(type as string, { bubbles: true, cancelable: true, clientX: x as number, clientY: y as number, button: button as number, buttons: type === 'pointerup' ? 0 : 1, pointerId: 7, pointerType: 'mouse', isPrimary: true }))
      },
      [type, x, y, button, target] as const,
    )
    await this.tick()
  }

  // ---- goldens -----------------------------------------------------------------------

  /**
   * Compare a value against its committed golden (recorded from the legacy Vue 3 build in
   * Chromium). Set UPDATE_GOLDEN=1 to (re)record; only allowed for that reference config.
   */
  async golden(name: string, value: unknown, tol: ToleranceSpec = DEFAULT_TOLERANCE, fromSpec?: string) {
    const specFile = fromSpec ?? this.info.file.split('/').pop()!.replace(/\.spec\.ts$/, '')
    const file = join(this.info.config.rootDir, '..', '__golden__', specFile, `${slug(name)}.json`)
    const data = JSON.parse(JSON.stringify(value))
    if (process.env.UPDATE_GOLDEN) {
      if (fromSpec || this.impl !== 'legacy-vue3' || this.info.project.name !== 'chromium') {
        // other configs just verify against what the reference config records
      } else {
        writeGolden(file, data)
        return
      }
    }
    const expected = readGolden(file)
    expect(expected, `missing golden ${file}; record with UPDATE_GOLDEN=1 ./bin/test`).not.toBeUndefined()
    expect(diff(data, expected, tol), `golden mismatch: ${name}`).toEqual([])
  }
  /** snapshot() + golden() in one go. */
  async expectSnapshot(name: string, tol?: ToleranceSpec, fromSpec?: string) {
    await this.golden(name, await this.snapshot(), tol, fromSpec)
  }
}

export const test = base.extend<{ impl: Impl; fb: FlipbookHandle }>({
  impl: ['legacy-vue3', { option: true }],
  fb: async ({ page, impl }, use, testInfo) => {
    const handle = new FlipbookHandle(page, impl, testInfo)
    const errors = handle.errors
    page.on('pageerror', (e) => errors.push(String(e)))
    await use(handle)
    // Any uncaught exception in the component is a failure, unless the test opted out.
    if (!handle.allowErrors) expect([...new Set(errors)].slice(0, 3), `uncaught page errors (${errors.length} total)`).toEqual([])
  },
})
export { expect }
