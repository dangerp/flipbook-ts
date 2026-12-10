import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE } from '../helpers/scenarios'

test.describe('cursor on the bounding box', () => {
  test('default: zoom-in', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.cursor()).toBe('zoom-in')
    expect(await fb.viewportCursor()).toBe('auto')
  })

  test('intermediate zoom can still zoom in; max zoom shows zoom-out', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.cursor()).toBe('zoom-in')
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.cursor()).toBe('zoom-out')
  })

  test('while zooming neither zoom flag holds, so the cursor falls back to grab', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(200)
    expect(await fb.cursor()).toBe('grab')
  })

  test('clickToZoom=false: grab', async ({ fb }) => {
    await fb.open({ pages: pages(6), clickToZoom: false }, LANDSCAPE)
    expect(await fb.cursor()).toBe('grab')
  })

  test('clickToZoom=false and dragToFlip=false: auto', async ({ fb }) => {
    await fb.open({ pages: pages(6), clickToZoom: false, dragToFlip: false }, LANDSCAPE)
    expect(await fb.cursor()).toBe('auto')
  })

  test('zooms=null with clickToZoom: no zoom possible, so grab', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: null }, LANDSCAPE)
    expect(await fb.cursor()).toBe('grab')
  })

  test('dragToFlip=false with clickToZoom: still zoom-in', async ({ fb }) => {
    await fb.open({ pages: pages(6), dragToFlip: false }, LANDSCAPE)
    expect(await fb.cursor()).toBe('zoom-in')
  })

  test('props are reactive', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.setProps({ clickToZoom: false })
    expect(await fb.cursor()).toBe('grab')
    await fb.setProps({ dragToFlip: false })
    expect(await fb.cursor()).toBe('auto')
  })
})

test.describe('cursor during gestures', () => {
  test('mouse down at zoom 1 shows grab; dragging a flip shows grabbing (also on the viewport)', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.page.mouse.move(600, 300)
    await fb.page.mouse.down()
    await fb.tick()
    expect(await fb.cursor()).toBe('grab')
    await fb.page.mouse.move(500, 300, { steps: 3 })
    await fb.tick()
    expect(await fb.cursor()).toBe('grabbing')
    expect(await fb.viewportCursor()).toBe('grabbing')
    await fb.page.mouse.up()
    await fb.advance(1200)
    expect(await fb.viewportCursor()).toBe('auto')
    expect(await fb.cursor()).toBe('zoom-in')
  })

  test('mouse down while zoomed shows all-scroll', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.page.mouse.move(400, 300)
    await fb.page.mouse.down()
    await fb.tick()
    expect(await fb.cursor()).toBe('all-scroll')
    await fb.page.mouse.move(380, 300, { steps: 2 }) // a real drag (not a click, which would cycle the zoom)
    await fb.page.mouse.up()
    await fb.tick()
    expect(await fb.cursor()).toBe('zoom-in')
  })

  test('mouse down with dragToFlip=false at zoom 1 keeps the idle cursor', async ({ fb }) => {
    await fb.open({ pages: pages(6), dragToFlip: false, clickToZoom: false }, LANDSCAPE)
    await fb.page.mouse.move(600, 300)
    await fb.page.mouse.down()
    await fb.tick()
    expect(await fb.cursor()).toBe('auto')
    await fb.page.mouse.up()
  })

  test('vertical drags do not switch to grabbing', async ({ fb }) => {
    await fb.open({ pages: pages(6), clickToZoom: false }, LANDSCAPE)
    await fb.page.mouse.move(600, 100)
    await fb.page.mouse.down()
    await fb.page.mouse.move(590, 400, { steps: 3 })
    await fb.tick()
    expect(await fb.cursor()).toBe('grab')
    await fb.page.mouse.up()
  })
})
