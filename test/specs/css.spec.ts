/**
 * The CSS API: computed styles of the documented classes. The library injects these as a
 * stylesheet scoped under `.flipbook`.
 */
import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT, dragFlip } from '../helpers/scenarios'

async function computed(fb: { page: import('@playwright/test').Page }, sel: string, props: string[], nth = 0) {
  return fb.page.locator(sel).nth(nth).evaluate((el, ps) => {
    const cs = getComputedStyle(el)
    const o: Record<string, string> = {}
    for (const p of ps) o[p] = cs.getPropertyValue(p)
    return o
  }, props)
}

test.describe('computed styles', () => {
  test('viewport fills the host and does not scroll at zoom 1', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    const box = await fb.viewport.boundingBox()
    expect([box!.width, box!.height]).toEqual([800, 600])
    expect((await computed(fb, '#host .viewport', ['overflow-x', 'overflow-y']))).toEqual({ 'overflow-x': 'visible', 'overflow-y': 'visible' })
  })

  test('zoomed + drag-to-scroll: overflow hidden; after touch: scroll', async ({ fb, browserName }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await computed(fb, '#host .viewport', ['overflow-x', 'overflow-y'])).toEqual({ 'overflow-x': 'hidden', 'overflow-y': 'hidden' })
    if (browserName === 'chromium') {
      await fb.dispatchTouch('touchstart', 10, 10)
      await fb.dispatchTouch('touchend', 10, 10) // also taps => zoom cycles; classes are what matter
      await fb.advance(600)
      expect(await computed(fb, '#host .viewport', ['overflow-x', 'overflow-y'])).toEqual({ 'overflow-x': 'scroll', 'overflow-y': 'scroll' })
    }
  })

  test('container, click zones, bounding box, pages', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await computed(fb, '#host .flipbook-container', ['position', 'transform-origin', 'user-select', 'width', 'height'])).toMatchObject({
      position: 'relative', 'transform-origin': '0px 0px', width: '800px', height: '600px',
    })
    expect(await computed(fb, '#host .click-to-flip.left', ['position', 'left', 'top', 'width', 'height'])).toEqual({ position: 'absolute', left: '0px', top: '0px', width: '400px', height: '600px' })
    expect(await computed(fb, '#host .click-to-flip.right', ['position', 'right', 'width'])).toEqual({ position: 'absolute', right: '0px', width: '400px' })
    expect(await computed(fb, '#host .bounding-box', ['position'])).toEqual({ position: 'absolute' })
    expect(await computed(fb, '#host img.page.fixed', ['position', 'backface-visibility'])).toEqual({ position: 'absolute', 'backface-visibility': 'hidden' })
  })

  test('polygons and lighting layers', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.5)
    expect(await computed(fb, '#host .polygon', ['position', 'top', 'left', 'background-repeat', 'backface-visibility', 'transform-origin'])).toMatchObject({
      position: 'absolute', top: '0px', left: '0px', 'background-repeat': 'no-repeat', 'backface-visibility': 'hidden',
    })
    expect((await computed(fb, '#host .polygon', ['transform-origin']))['transform-origin']).toBe('0px 300px')
    expect(await computed(fb, '#host .polygon .lighting', ['width', 'height'])).toEqual({ width: '41px', height: '600px' })
  })

  test('blank polygons are light grey', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, PORTRAIT)
    await fb.invoke('flipRight')
    await fb.advance(300)
    const bg = await fb.page.locator('#host .polygon.blank').first().evaluate((e) => getComputedStyle(e).backgroundColor)
    expect(bg).toBe('rgb(221, 221, 221)')
  })

  test('public structure: root > .viewport, then the visually hidden live region', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    const structure = await fb.page.evaluate(() => {
      const root = document.getElementById('host')!.firstElementChild!
      return { rootTag: root.tagName, children: Array.from(root.children).map((c) => c.className) }
    })
    expect(structure).toEqual({ rootTag: 'DIV', children: ['viewport drag-to-scroll', 'announcer'] })
    // intended change from the original (which had only .viewport): the live region announces page changes
  })
})
