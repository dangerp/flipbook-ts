import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT } from '../helpers/scenarios'

const names = (events: { name: string }[]) => events.map((e) => e.name)

test.describe('touch events (Chromium only: other desktop engines have no Touch constructor)', () => {
  test.skip(({ browserName }) => browserName !== 'chromium', 'Touch / TouchEvent constructors')

  test('swipe left flips right; touchmove default is prevented while dragging', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 300)
    expect(await fb.dispatchTouch('touchmove', 560, 300)).toBe(true)
    expect(await fb.dispatchTouch('touchmove', 400, 300)).toBe(true)
    await fb.dispatchTouch('touchend', 400, 300)
    await fb.advance(900)
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['flip-right-start', [1]],
      ['flip-right-end', [3]],
    ])
  })

  test('the first touchstart removes the drag-to-scroll class', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    expect(await fb.classes('#host .viewport')).toContain('drag-to-scroll')
    await fb.dispatchTouch('touchstart', 600, 300)
    expect(await fb.classes('#host .viewport')).not.toContain('drag-to-scroll')
    await fb.dispatchTouch('touchend', 600, 300)
  })

  test('tap zooms in at the touch point', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 150)
    await fb.dispatchTouch('touchend', 600, 150)
    await fb.advance(600)
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['zoom-start', [2]],
      ['zoom-end', [2]],
    ])
    const s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([600, 150])
  })

  test('vertical movement does not flip and is not prevented', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 100)
    expect(await fb.dispatchTouch('touchmove', 590, 400)).toBe(false)
    await fb.dispatchTouch('touchend', 590, 400)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })

  test('dragToFlip=false: not prevented, no flip', async ({ fb }) => {
    await fb.open({ pages: pages(8), dragToFlip: false, clickToZoom: false }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 300)
    expect(await fb.dispatchTouch('touchmove', 300, 300)).toBe(false)
    await fb.dispatchTouch('touchend', 300, 300)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })

  test('release before 1/4 reverts; touchcancel behaves like touchend', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 300)
    await fb.dispatchTouch('touchmove', 540, 300)
    await fb.dispatchTouch('touchcancel', 540, 300)
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
    expect(await fb.state()).toMatchObject({ page: 1, canFlipRight: true })
    await fb.dispatchTouch('touchstart', 600, 300)
    await fb.dispatchTouch('touchmove', 400, 300)
    await fb.dispatchTouch('touchcancel', 400, 300)
    await fb.advance(900)
    expect(await fb.state()).toMatchObject({ page: 3 })
  })

  test('while zoomed, touch drags are left to native scrolling (no scroll applied by the component)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    const before = await fb.snapshot()
    await fb.dispatchTouch('touchstart', 400, 300)
    expect(await fb.dispatchTouch('touchmove', 300, 250)).toBe(false)
    await fb.dispatchTouch('touchend', 300, 250)
    const after = await fb.snapshot()
    expect([after.viewport!.scrollLeft, after.viewport!.scrollTop]).toEqual([before.viewport!.scrollLeft, before.viewport!.scrollTop])
    expect(after.viewport!.classes).not.toContain('drag-to-scroll')
  })

  test('once touch is seen, pointer and mouse events are ignored', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 300)
    await fb.dispatchTouch('touchend', 600, 300)
    await fb.mouseDrag([600, 300], [300, 300]) // real mouse: pointer + mouse events
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
    await fb.dispatchMouse('mousedown', 600, 300)
    await fb.dispatchMouse('mousemove', 300, 300)
    await fb.dispatchMouse('mouseup', 300, 300)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })

  test('after touch, a real mouse press leaves the cursor idle (pointer handlers are inert)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.dispatchTouch('touchstart', 600, 100)
    await fb.dispatchTouch('touchmove', 600, 150) // 50px vertical: neither a flip nor a tap
    await fb.dispatchTouch('touchend', 600, 150)
    expect(await fb.cursor()).toBe('zoom-in')
    await fb.page.mouse.move(600, 300)
    await fb.page.mouse.down()
    await fb.tick()
    expect(await fb.cursor()).toBe('zoom-in')
    await fb.page.mouse.up()
  })

  test('single-page mode swipe', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.dispatchTouch('touchstart', 300, 300)
    await fb.dispatchTouch('touchmove', 100, 300)
    await fb.dispatchTouch('touchend', 100, 300)
    await fb.advance(900)
    expect(await fb.state()).toMatchObject({ page: 2 })
  })
})

test.describe('legacy mouse-event path (no pointer events)', () => {
  test('mousedown / mousemove / mouseup drag flips', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.dispatchMouse('mousedown', 600, 300)
    await fb.dispatchMouse('mousemove', 540, 300)
    await fb.dispatchMouse('mousemove', 400, 300)
    await fb.dispatchMouse('mouseup', 400, 300)
    await fb.advance(900)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
  })

  test('click zooms', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.dispatchMouse('mousedown', 300, 300)
    await fb.dispatchMouse('mouseup', 300, 300)
    await fb.advance(600)
    expect(names(await fb.events())).toEqual(['zoom-start', 'zoom-end'])
  })

  test('right button is ignored', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchMouse('mousedown', 600, 300, { button: 2 })
    await fb.dispatchMouse('mousemove', 300, 300)
    await fb.dispatchMouse('mouseup', 300, 300)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })

  test('mousemove without a prior mousedown does nothing', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchMouse('mousemove', 600, 300)
    await fb.dispatchMouse('mousemove', 300, 300)
    await fb.advance(100)
    expect(await fb.polygons.count()).toBe(0)
  })

  test('zoomed: mouse drag pans', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.dispatchMouse('mousedown', 400, 300)
    await fb.dispatchMouse('mousemove', 300, 250)
    await fb.dispatchMouse('mouseup', 300, 250)
    const s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([500, 350])
  })

  test('once a pointerdown has been seen, mouse events are ignored', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchPointer('pointerdown', 600, 300)
    await fb.dispatchPointer('pointerup', 600, 300)
    await fb.dispatchMouse('mousedown', 600, 300)
    await fb.dispatchMouse('mousemove', 300, 300)
    await fb.dispatchMouse('mouseup', 300, 300)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })
})

test.describe('synthetic pointer events', () => {
  test('pointerdown/move/up drives a flip; pointercancel behaves like pointerup', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchPointer('pointerdown', 600, 300)
    await fb.dispatchPointer('pointermove', 540, 300)
    await fb.dispatchPointer('pointermove', 400, 300)
    await fb.dispatchPointer('pointercancel', 400, 300)
    await fb.advance(900)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
  })

  test('non-primary button pointerdown is ignored', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.dispatchPointer('pointerdown', 600, 300, { button: 2 })
    await fb.dispatchPointer('pointermove', 300, 300)
    await fb.dispatchPointer('pointerup', 300, 300)
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })
})
