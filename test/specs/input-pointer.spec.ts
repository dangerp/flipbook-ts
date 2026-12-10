import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT, dragFlip } from '../helpers/scenarios'

const names = (events: { name: string }[]) => events.map((e) => e.name)

test.describe('drag to flip (real mouse -> pointer events)', () => {
  test('dragging left past the threshold and releasing completes the flip', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [400, 300], { release: false })
    await fb.advance(48)
    expect(await fb.state()).toMatchObject({ canFlipLeft: false, canFlipRight: false }) // flip in progress
    expect(await fb.events()).toEqual([]) // no start event until released: flipAuto emits it
    await fb.page.mouse.up()
    await fb.tick()
    await fb.advance(700)
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['flip-right-start', [1]],
      ['flip-right-end', [3]],
    ])
    expect(await fb.state()).toMatchObject({ page: 3 })
  })

  test('characterization: completing a dragged flip from progress p takes flipDuration * (1-p)^2', async ({ fb }) => {
    // flipAuto: duration = flipDuration * (1 - p); ratio = p + t / duration  =>  t_end = duration * (1 - p)
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.5)
    await fb.page.mouse.up()
    await fb.advance(700)
    let [start, end] = await fb.events()
    expect(end.t - start.t).toBeGreaterThanOrEqual(250)
    expect(end.t - start.t).toBeLessThanOrEqual(282)
  })

  test('characterization: same, from progress 0.3 (490ms)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.3)
    await fb.page.mouse.up()
    await fb.advance(800)
    const [start, end] = await fb.events()
    expect(end.t - start.t).toBeGreaterThanOrEqual(490)
    expect(end.t - start.t).toBeLessThanOrEqual(522)
  })

  test('dragging right on a later spread flips left', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.flip('right')
    await fb.mouseDrag([200, 300], [450, 300])
    await fb.advance(900)
    expect(await fb.state()).toMatchObject({ page: 1 })
    expect(names(await fb.events()).slice(-2)).toEqual(['flip-left-start', 'flip-left-end'])
  })

  test('releasing before 1/4 of the page reverts, with no flip events', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.2)
    await fb.page.mouse.up()
    await fb.advance(500)
    expect(await fb.events()).toEqual([])
    expect(await fb.state()).toMatchObject({ page: 1, canFlipRight: true, canFlipLeft: false })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg', '/fixtures/pages/page-02.svg'])
    expect(await fb.polygons.count()).toBe(0)
  })

  test('threshold is progress > 1/4 (exactly 100px of a 400px page reverts, 104px completes)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [500, 300]) // 100px => 0.25, not > 0.25
    await fb.advance(500)
    expect(await fb.events()).toEqual([])
    await fb.mouseDrag([600, 300], [496, 300]) // 104px
    await fb.advance(900)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
  })

  test('progress is clamped at 1 when dragging farther than a page', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([700, 300], [100, 300], { release: false })
    await fb.advance(48)
    const z = await fb.polygons.evaluateAll((els) => els.map((e) => (e as HTMLElement).style.zIndex))
    expect(z.length).toBe(20)
    await fb.page.mouse.up()
    await fb.advance(100) // remaining duration is 0 -> completes at once
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
  })

  test('cannot drag backwards from the first page', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.mouseDrag([200, 300], [500, 300])
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
    expect(await fb.polygons.count()).toBe(0)
  })

  test('predominantly vertical drags do not flip', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.mouseDrag([600, 100], [560, 400])
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
  })

  test('dragToFlip=false disables dragging', async ({ fb }) => {
    await fb.open({ pages: pages(8), dragToFlip: false, clickToZoom: false }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [300, 300])
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('swipeMin: flip starts only after moving at least swipeMin px', async ({ fb }) => {
    await fb.open({ pages: pages(8), swipeMin: 50, clickToZoom: false }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [560, 300], { steps: 2, release: false }) // 40px < 50
    await fb.advance(48)
    expect(await fb.polygons.count()).toBe(0)
    await fb.page.mouse.move(540, 300)
    await fb.advance(48)
    expect(await fb.polygons.count()).toBe(20)
    await fb.page.mouse.up()
    await fb.advance(1100)
  })

  test('right mouse button is ignored', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.page.mouse.move(600, 300)
    await fb.page.mouse.down({ button: 'right' })
    await fb.page.mouse.move(400, 300, { steps: 5 })
    await fb.page.mouse.up({ button: 'right' })
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
    expect(await fb.polygons.count()).toBe(0)
  })

  test('pointer capture: drag keeps working when the pointer leaves the book', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    // y ends below the host (600px high)
    await fb.mouseDrag([700, 500], [400, 640], { release: false, steps: 8 })
    await fb.advance(48)
    expect(await fb.polygons.count()).toBe(20)
    await fb.page.mouse.up()
    await fb.advance(1100)
    expect(await fb.state()).toMatchObject({ page: 3 })
  })

  test('single-page mode: dragging left flips right', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.mouseDrag([300, 300], [100, 300])
    await fb.advance(900)
    expect(await fb.state()).toMatchObject({ page: 2 })
  })

  test('forwardDirection left: dragging right is forward', async ({ fb }) => {
    await fb.open({ pages: pages(8), forwardDirection: 'left' }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [300, 300]) // leftwards is "back" here, and there is no previous page
    await fb.advance(900)
    expect(await fb.events()).toEqual([])
    await fb.mouseDrag([100, 300], [300, 300]) // rightwards is forward
    await fb.advance(900)
    expect(await fb.state()).toMatchObject({ page: 3 })
    expect((await fb.events())[0].name).toBe('flip-left-start')
  })
})

test.describe('thresholds and single-page reverts', () => {
  test('swipeMin boundary: moving exactly swipeMin px starts a flip and is not a click', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [597, 300], { steps: 1, release: false })
    await fb.advance(48)
    expect(await fb.polygons.count()).toBe(20)
    await fb.page.mouse.up()
    await fb.advance(800)
    expect(await fb.events()).toEqual([]) // reverted (3/400 < 1/4) and no zoom
    expect(await fb.state()).toMatchObject({ page: 1, canFlipRight: true })
  })

  test('swipeMin boundary, rightward: exactly swipeMin px starts a backward flip', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.flip('right')
    await fb.mouseDrag([200, 300], [203, 300], { steps: 1, release: false })
    await fb.advance(48)
    expect(await fb.polygons.count()).toBe(20)
    await fb.page.mouse.up()
    await fb.advance(800)
    expect(await fb.state()).toMatchObject({ page: 3, canFlipLeft: true })
  })

  test('one pixel short of swipeMin is only a click', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([600, 300], [598, 300], { steps: 1 })
    await fb.advance(800)
    expect(names(await fb.events())).toEqual(['zoom-start', 'zoom-end'])
    expect(await fb.polygons.count()).toBe(0)
  })

  test('single-page: reverting a forward drag restores the flags', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await dragFlip(fb, 'right', 0.2, { startX: 300 })
    await fb.page.mouse.up()
    await fb.advance(800)
    expect(await fb.events()).toEqual([])
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false, canFlipRight: true })
    expect(await fb.polygons.count()).toBe(0)
  })

  test('single-page: reverting a backward drag restores the flags', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.flip('right')
    await dragFlip(fb, 'left', 0.2, { startX: 100 })
    await fb.page.mouse.up()
    await fb.advance(800)
    expect(await fb.state()).toMatchObject({ page: 2, canFlipLeft: true, canFlipRight: true })
    expect(await fb.polygons.count()).toBe(0)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-02.svg'])
  })

  test('single-page: completing a backward drag', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.flip('right')
    await dragFlip(fb, 'left', 0.6, { startX: 100 })
    await fb.page.mouse.up()
    await fb.advance(800)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false })
  })
})

test.describe('click (small movement) to zoom', () => {
  test('click cycles through the zooms: 1 -> 2 -> 4 -> 1', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    const targets: number[] = []
    for (let i = 0; i < 3; i++) {
      await fb.mouseClick(300, 300)
      await fb.advance(600)
      targets.push(...(await fb.events()).filter((e) => e.name === 'zoom-start').map((e) => e.args[0] as number).slice(targets.length))
    }
    expect(targets).toEqual([2, 4, 1])
  })

  test('click zooms around the click point', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseClick(600, 150)
    await fb.advance(600)
    const s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([600, 150])
  })

  test('clickToZoom=false: click does nothing', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, LANDSCAPE)
    await fb.mouseClick(300, 300)
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
  })

  test('a drag shorter than swipeMin still counts as a click', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseDrag([300, 300], [301.5, 300], { steps: 1 })
    await fb.advance(600)
    expect(names(await fb.events())).toEqual(['zoom-start', 'zoom-end'])
  })

  test('click does not flip', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseClick(700, 300)
    await fb.advance(1200)
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('clicking again while still zooming is NOT blocked (zoomAt ignores the zooming flag)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.mouseClick(300, 300)
    await fb.advance(200)
    await fb.mouseClick(300, 300)
    await fb.advance(800)
    expect((await fb.events()).filter((e) => e.name === 'zoom-start').map((e) => e.args[0])).toEqual([2, 4])
  })
})

test.describe('dragging while zoomed pans the view (mouse)', () => {
  test('drag pans by the pointer movement', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.mouseDrag([400, 300], [300, 250], { release: false })
    await fb.tick()
    let s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([500, 350])
    await fb.page.mouse.move(450, 330)
    await fb.tick()
    s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([350, 270])
    await fb.page.mouse.up()
    await fb.tick()
    s = await fb.snapshot()
    expect([s.viewport!.scrollLeft, s.viewport!.scrollTop]).toEqual([350, 270])
  })

  test('panning is clamped to the book', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.mouseDrag([400, 300], [-300, 300]) // would pan far right
    await fb.tick()
    const s = await fb.snapshot()
    expect(s.viewport!.scrollLeft).toBe(800)
  })

  test('pan then release does not change zoom, and does not flip', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.mouseDrag([600, 300], [300, 300])
    await fb.advance(1200)
    expect(names(await fb.events())).toEqual(['zoom-start', 'zoom-end'])
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('click while zoomed cycles to the next zoom', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.mouseClick(400, 300)
    await fb.advance(600)
    expect((await fb.events()).filter((e) => e.name === 'zoom-start').map((e) => e.args[0])).toEqual([2, 4])
  })
})
