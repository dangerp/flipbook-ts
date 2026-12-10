import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE } from '../helpers/scenarios'

const scroll = async (fb: { snapshot(): Promise<{ viewport?: { scrollLeft: number; scrollTop: number } }> }) => {
  const s = await fb.snapshot()
  return [s.viewport!.scrollLeft, s.viewport!.scrollTop]
}

test.describe("wheel: 'scroll' (default)", () => {
  test('at zoom 1 the wheel is not handled', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, 120)).toBe(false)
    expect(await scroll(fb)).toEqual([0, 0])
  })

  test('when zoomed it scrolls by the wheel delta and prevents default', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await scroll(fb)).toEqual([400, 300])
    expect(await fb.dispatchWheel(50, 30)).toBe(true)
    expect(await scroll(fb)).toEqual([450, 330])
    expect(await fb.dispatchWheel(-500, -1000)).toBe(true)
    expect(await scroll(fb)).toEqual([0, 0])
  })

  test('is not handled once touch input has been seen (native scrolling takes over)', async ({ fb, browserName }) => {
    test.skip(browserName !== 'chromium', 'needs Touch constructor')
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.dispatchTouch('touchstart', 10, 10)
    await fb.dispatchTouch('touchend', 10, 10)
    await fb.advance(600) // the tap zooms to 4x
    const before = await scroll(fb)
    expect(await fb.dispatchWheel(50, 30)).toBe(false)
    expect(await scroll(fb)).toEqual(before)
  })

  test('a real wheel gesture scrolls the zoomed view (Chromium)', async ({ fb, browserName }) => {
    test.skip(browserName !== 'chromium', 'wheel delta units differ per engine')
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.page.mouse.move(400, 300)
    await fb.page.mouse.wheel(40, 20)
    await fb.tick()
    expect(await scroll(fb)).toEqual([440, 320])
  })
})

test.describe("wheel: 'zoom'", () => {
  test('deltaY >= 100 zooms out, <= -100 zooms in, both prevented', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'zoom' }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, -100)).toBe(true)
    await fb.advance(600)
    expect(await fb.dispatchWheel(0, -150)).toBe(true)
    await fb.advance(600)
    expect(await fb.dispatchWheel(0, 100)).toBe(true)
    await fb.advance(600)
    expect((await fb.events()).filter((e) => e.name === 'zoom-start').map((e) => e.args[0])).toEqual([2, 4, 2])
  })

  test('small deltas are ignored and not prevented', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'zoom' }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, 99)).toBe(false)
    expect(await fb.dispatchWheel(0, -99)).toBe(false)
    expect(await fb.dispatchWheel(0, 0)).toBe(false)
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
  })

  test('zoom-out at zoom 1 is still prevented (but does nothing)', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'zoom' }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, 200)).toBe(true)
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
  })

  test('zooms around the pointer position', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'zoom' }, LANDSCAPE)
    await fb.dispatchWheel(0, -100, 600, 150)
    await fb.advance(600)
    expect(await scroll(fb)).toEqual([600, 150])
  })

  test('does not scroll when zoomed', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'zoom' }, LANDSCAPE)
    await fb.dispatchWheel(0, -100)
    await fb.advance(600)
    expect(await fb.dispatchWheel(50, 50)).toBe(false)
    expect(await scroll(fb)).toEqual([400, 300])
  })

  test('wheel prop is reactive', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, -100)).toBe(false)
    await fb.setProps({ wheel: 'zoom' })
    expect(await fb.dispatchWheel(0, -100)).toBe(true)
  })

  test('an unknown wheel value does nothing', async ({ fb }) => {
    await fb.open({ pages: pages(6), wheel: 'none' }, LANDSCAPE)
    expect(await fb.dispatchWheel(0, -100)).toBe(false)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.dispatchWheel(50, 50)).toBe(false)
  })
})
