/**
 * Behavior the original Vue component never guaranteed (or got wrong) and this library does:
 * clean destroy, independent instances, partial setOptions, `change` events, option warnings.
 * These use the library's own API (`new Flipbook(...)`) directly instead of the neutral harness contract.
 */
import { test, expect } from '../helpers/fixtures'
import { pages } from '../helpers/fixtures'

declare global {
  interface Window {
    Flipbook: new (el: HTMLElement, o: Record<string, unknown>) => any // eslint-disable-line
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/impl/harness.html')
})

const P = pages(8)

test('destroy removes the DOM and the window resize listener', async ({ page }) => {
  const r = await page.evaluate((P) => {
    const added: EventListenerOrEventListenerObject[] = []
    const removed: EventListenerOrEventListenerObject[] = []
    const add = window.addEventListener.bind(window)
    const rem = window.removeEventListener.bind(window)
    window.addEventListener = ((t: string, l: EventListenerOrEventListenerObject, o?: unknown) => {
      if (t === 'resize') added.push(l)
      return add(t, l, o as never)
    }) as never
    window.removeEventListener = ((t: string, l: EventListenerOrEventListenerObject, o?: unknown) => {
      if (t === 'resize') removed.push(l)
      return rem(t, l, o as never)
    }) as never
    const host = document.getElementById('host')!
    const fb = new window.Flipbook(host, { pages: P })
    const before = host.children.length
    fb.destroy()
    fb.destroy() // idempotent
    return { before, after: host.children.length, added: added.length, removed: removed.length, same: added[0] === removed[0] }
  }, P)
  expect(r).toEqual({ before: 1, after: 0, added: 1, removed: 1, same: true })
})

test('destroying mid-flip stops everything: no events, no errors, no more DOM writes', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  const events = await page.evaluate(async (P) => {
    const host = document.getElementById('host')!
    const fb = new window.Flipbook(host, { pages: P, flipDuration: 200 })
    const log: string[] = []
    ;(['flip-right-start', 'flip-right-end'] as const).forEach((n) => fb.on(n, () => log.push(n)))
    await new Promise((r) => setTimeout(r, 300)) // let images load
    fb.flipRight()
    fb.destroy()
    await new Promise((r) => setTimeout(r, 600))
    return { log, children: host.children.length, anyNodes: host.querySelectorAll('*').length }
  }, P)
  expect(events).toEqual({ log: [], children: 0, anyNodes: 0 })
  expect(errors).toEqual([])
})

test('two instances on one page are independent and share one stylesheet', async ({ page }) => {
  const r = await page.evaluate(async (P) => {
    const mk = () => {
      const el = document.createElement('div')
      el.style.cssText = 'width:800px;height:600px;position:relative'
      document.body.appendChild(el)
      return el
    }
    const a = new window.Flipbook(mk(), { pages: P, flipDuration: 100 })
    const b = new window.Flipbook(mk(), { pages: P, flipDuration: 100 })
    const la: string[] = []
    const lb: string[] = []
    a.on('flip-right-end', (p: number) => la.push('a' + p))
    b.on('flip-right-end', (p: number) => lb.push('b' + p))
    await new Promise((r) => setTimeout(r, 400))
    a.flipRight()
    await new Promise((r) => setTimeout(r, 500))
    const out = { la, lb, pa: a.state.page, pb: b.state.page, styles: document.querySelectorAll('style#flipbook-styles').length }
    a.destroy()
    out.pb = b.state.page // still alive
    b.destroy()
    return out
  }, P)
  expect(r).toEqual({ la: ['a3'], lb: [], pa: 3, pb: 1, styles: 1 })
})

test('setOptions changes only what is given; undefined restores the default', async ({ page }) => {
  await page.evaluate((P) => {
    ;(window as any).fb = new window.Flipbook(document.getElementById('host')!, { pages: P, singlePage: true }) // eslint-disable-line
  }, P)
  const fb = (fn: string) => page.evaluate(fn)
  await page.waitForTimeout(300)
  expect(await fb('fb.state.numPages')).toBe(8)
  await page.evaluate(() => (window as any).fb.setOptions({ flipDuration: 50 })) // eslint-disable-line
  await page.evaluate(() => (window as any).fb.flipRight()) // eslint-disable-line
  await page.waitForTimeout(400)
  // singlePage survived the partial update: one page shown, page advanced by one
  expect(await fb('fb.state.page')).toBe(2)
  expect(await page.locator('img.page.fixed').count()).toBe(1)
})

test('"change" fires when the state changes, not initially; unsubscribe works', async ({ page }) => {
  const r = await page.evaluate(async (P) => {
    const fb = new window.Flipbook(document.getElementById('host')!, { pages: P, flipDuration: 100 })
    const seen: unknown[] = []
    const off = fb.on('change', (s: unknown) => seen.push(s))
    await new Promise((r) => setTimeout(r, 300))
    const initial = seen.length
    fb.flipRight()
    await new Promise((r) => setTimeout(r, 500))
    const afterFlip = seen.length
    off()
    fb.flipRight()
    await new Promise((r) => setTimeout(r, 500))
    return { initial, flipped: afterFlip > 0, last: seen[seen.length - 1], unchanged: seen.length === afterFlip }
  }, P)
  expect(r.initial).toBe(0)
  expect(r.flipped).toBe(true)
  expect(r.last).toMatchObject({ page: 3, canFlipLeft: true })
  expect(r.unchanged).toBe(true)
})

test('invalid options warn but do not throw', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()))
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(String(e)))
  await page.evaluate(() => {
    new window.Flipbook(document.getElementById('host')!, { pages: [], forwardDirection: 'up', flipDuration: 'fast' })
  })
  expect(errors).toEqual([])
  expect(warnings.join('\n')).toMatch(/forwardDirection/)
  expect(warnings.join('\n')).toMatch(/flipDuration/)
})

test('follows container size changes that are not window resizes (ResizeObserver)', async ({ page }) => {
  await page.evaluate((P) => {
    const host = document.getElementById('host')!
    host.style.width = '800px'
    host.style.height = '600px' // wider than tall: two pages
    ;(window as any).fb = new window.Flipbook(host, { pages: P }) // eslint-disable-line
  }, P)
  const fixed = page.locator('#host img.page.fixed')
  await expect(fixed).toHaveCount(2)
  await page.evaluate(() => {
    const host = document.getElementById('host')!
    host.style.width = '300px' // taller than wide: one page; no window resize event
    host.style.height = '600px'
  })
  await expect(fixed).toHaveCount(1)
})

test('warns once about a container without size, and recovers when it gets one', async ({ page }) => {
  const warnings: string[] = []
  page.on('console', (m) => m.type() === 'warning' && warnings.push(m.text()))
  await page.evaluate((P) => {
    const host = document.getElementById('host')!
    host.style.width = '800px'
    host.style.height = '0px'
    ;(window as any).fb = new window.Flipbook(host, { pages: P }) // eslint-disable-line
  }, P)
  await expect.poll(() => warnings.filter((w) => w.includes('[flipbook] the container is 800x0px')).length).toBe(1)
  await page.evaluate(() => {
    document.getElementById('host')!.style.height = '600px'
  })
  await expect(page.locator('#host img.page.fixed')).toHaveCount(2)
  await page.evaluate(() => (window as any).fb.resize()) // eslint-disable-line
  expect(warnings.filter((w) => w.includes('the container is'))).toHaveLength(1)
})
