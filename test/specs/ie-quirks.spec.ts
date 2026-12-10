import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE } from '../helpers/scenarios'
import { dragFlip } from '../helpers/scenarios'

const TRIDENT = 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko'

test.describe('IE 11 (Trident user agent) code paths', () => {
  test('idle cursor is always auto', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, { ...LANDSCAPE, userAgent: TRIDENT })
    expect(await fb.cursor()).toBe('auto')
  })

  test('gestures still set the active cursor', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, { ...LANDSCAPE, userAgent: TRIDENT })
    await dragFlip(fb, 'right', 0.3)
    expect(await fb.cursor()).toBe('grabbing')
    await fb.page.mouse.up()
    await fb.advance(1000)
    expect(await fb.cursor()).toBe('auto')
  })

  test('no specular (gloss) gradient: only the ambient shading gradient', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, { ...LANDSCAPE, userAgent: TRIDENT })
    await dragFlip(fb, 'right', 0.4)
    const grads = await fb.page.locator('#host .lighting').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.backgroundImage))
    expect(grads.length).toBe(20)
    for (const g of grads) expect((g.match(/linear-gradient\(/g) || []).length).toBe(1)
  })

  test('non-IE has both gradients', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.4)
    const grads = await fb.page.locator('#host .lighting').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.backgroundImage))
    for (const g of grads) expect((g.match(/linear-gradient\(/g) || []).length).toBe(2)
  })

  test('zoom jumps to the target on the first frame', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, { ...LANDSCAPE, userAgent: TRIDENT })
    await fb.invoke('zoomIn')
    await fb.advance(16)
    const s = await fb.snapshot()
    expect(s.container!.transform).toBe('scale(2)')
    await fb.advance(600)
    expect((await fb.events()).map((e) => e.name)).toEqual(['zoom-start', 'zoom-end'])
  })

  test('gloss=0 and ambient=1 remove their gradients entirely (any browser)', async ({ fb }) => {
    await fb.open({ pages: pages(6), gloss: 0, ambient: 1 }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.4)
    const grads = await fb.page.locator('#host .lighting').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.backgroundImage))
    expect(grads.every((g) => g === '' || g === 'none')).toBe(true)
    const display = await fb.page.locator('#host .lighting').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.display))
    expect(display.every((d) => d === 'none')).toBe(true)
  })
})
