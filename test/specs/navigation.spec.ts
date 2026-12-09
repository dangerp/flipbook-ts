import { test, expect, pages, pagesWithCover } from '../helpers/fixtures'

const LANDSCAPE = { width: 800, height: 600 }
const PORTRAIT = { width: 400, height: 600 }
const names = (events: { name: string }[]) => events.map((e) => e.name)

test.describe('automatic flipping, two-page mode', () => {
  test('flipRight: events, page and flags', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false, canFlipRight: true })
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 3, canFlipLeft: true, canFlipRight: true })
    const ev = await fb.events()
    expect(ev.map((e) => [e.name, e.args])).toEqual([
      ['flip-right-start', [1]],
      ['flip-right-end', [3]],
    ])
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg', '/fixtures/pages/page-04.svg'])
  })

  test('flipLeft goes back; events carry the page numbers before/after', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    await fb.flip('left')
    expect(await fb.state()).toMatchObject({ page: 3 })
    const ev = await fb.events()
    expect(ev.map((e) => [e.name, e.args])).toEqual([
      ['flip-right-start', [1]],
      ['flip-right-end', [3]],
      ['flip-right-start', [3]],
      ['flip-right-end', [5]],
      ['flip-left-start', [5]],
      ['flip-left-end', [3]],
    ])
  })

  test('start event fires ~2 frames after the call; end event one flipDuration later', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    const t0 = await fb.now()
    await fb.flip('right')
    const [start, end] = await fb.events()
    expect(start.t - t0).toBeGreaterThanOrEqual(16)
    expect(start.t - t0).toBeLessThanOrEqual(48)
    expect(end.t - start.t).toBeGreaterThanOrEqual(1000)
    expect(end.t - start.t).toBeLessThanOrEqual(1032)
  })

  test('flipDuration prop controls the animation length', async ({ fb }) => {
    await fb.open({ pages: pages(8), flipDuration: 300 }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(400)
    const [start, end] = await fb.events()
    expect(end.t - start.t).toBeGreaterThanOrEqual(300)
    expect(end.t - start.t).toBeLessThanOrEqual(332)
  })

  test('flipDuration 0 completes on the first frame', async ({ fb }) => {
    await fb.open({ pages: pages(8), flipDuration: 0 }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(80)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
    expect(await fb.state()).toMatchObject({ page: 3 })
  })

  test('cannot flip while a flip is running (flags false, extra calls ignored)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(500)
    expect(await fb.state()).toMatchObject({ canFlipLeft: false, canFlipRight: false })
    await fb.invoke('flipRight')
    await fb.invoke('flipLeft')
    await fb.advance(700)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
    expect(await fb.state()).toMatchObject({ page: 3 })
  })

  test('flipLeft on the first spread and flipRight on the last are no-ops', async ({ fb }) => {
    await fb.open({ pages: pages(4) }, LANDSCAPE)
    await fb.invoke('flipLeft')
    await fb.advance(1200)
    expect(await fb.events()).toEqual([])
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 3, canFlipRight: false })
    await fb.invoke('flipRight')
    await fb.advance(1200)
    expect(names(await fb.events())).toEqual(['flip-right-start', 'flip-right-end'])
  })

  test('flip all the way through and back', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    const seen: number[] = []
    for (let i = 0; i < 2; i++) {
      await fb.flip('right')
      seen.push((await fb.state()).page)
    }
    for (let i = 0; i < 2; i++) {
      await fb.flip('left')
      seen.push((await fb.state()).page)
    }
    expect(seen).toEqual([3, 5, 3, 1])
  })
})

test.describe('automatic flipping, single-page mode', () => {
  test('flipRight / flipLeft move one page at a time', async ({ fb }) => {
    await fb.open({ pages: pages(4) }, PORTRAIT)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false, canFlipRight: true })
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 2, canFlipLeft: true, canFlipRight: true })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-02.svg'])
    await fb.flip('right')
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 4, canFlipRight: false })
    await fb.flip('left')
    expect(await fb.state()).toMatchObject({ page: 3 })
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['flip-right-start', [1]],
      ['flip-right-end', [2]],
      ['flip-right-start', [2]],
      ['flip-right-end', [3]],
      ['flip-right-start', [3]],
      ['flip-right-end', [4]],
      ['flip-left-start', [4]],
      ['flip-left-end', [3]],
    ])
  })

  test('null cover: cannot flip back onto the null page', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(4) }, PORTRAIT)
    expect(await fb.state()).toMatchObject({ page: 1, numPages: 4, canFlipLeft: false })
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 2, canFlipLeft: true })
    await fb.flip('left')
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
  })
})

test.describe('automatic flipping with a null cover, two-page mode', () => {
  test('cover alone, then spreads 2|3, 4|5 ...', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 2, canFlipLeft: true })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-02.svg', '/fixtures/pages/page-03.svg'])
    await fb.flip('right')
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-04.svg', '/fixtures/pages/page-05.svg'])
    expect(await fb.state()).toMatchObject({ page: 4 })
    await fb.flip('left')
    await fb.flip('left')
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false })
    expect((await fb.events()).filter((e) => e.name.endsWith('-start')).map((e) => e.args[0])).toEqual([1, 2, 4, 2])
  })
})

test.describe('forwardDirection: "left" (right-to-left documents)', () => {
  test('forward is leftwards; canFlip flags are mirrored', async ({ fb }) => {
    await fb.open({ pages: pages(6), forwardDirection: 'left' }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: true, canFlipRight: false })
    // page 1 on the right, page 2 on the left
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-02.svg', '/fixtures/pages/page-01.svg'])
  })

  test('flipLeft advances; events are named by the visual direction', async ({ fb }) => {
    await fb.open({ pages: pages(6), forwardDirection: 'left' }, LANDSCAPE)
    await fb.flip('left')
    expect(await fb.state()).toMatchObject({ page: 3, canFlipLeft: true, canFlipRight: true })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-04.svg', '/fixtures/pages/page-03.svg'])
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 1 })
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['flip-left-start', [1]],
      ['flip-left-end', [3]],
      ['flip-right-start', [3]],
      ['flip-right-end', [1]],
    ])
  })

  test('single-page mode, forwardDirection left', async ({ fb }) => {
    await fb.open({ pages: pages(4), forwardDirection: 'left' }, PORTRAIT)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: true, canFlipRight: false })
    await fb.flip('left')
    expect(await fb.state()).toMatchObject({ page: 2, canFlipRight: true })
    await fb.flip('right')
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('null cover with forwardDirection left: cover alone on the left', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6), forwardDirection: 'left' }, LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    const [left] = await fb.fixedPages.evaluateAll((els) => els.map((e) => (e as HTMLElement).style.left))
    expect(left).toBe('0px')
  })
})

test.describe('click-to-flip zones', () => {
  // 1000px wide viewport, 800px book => 100px margins that belong to the click-to-flip zones
  const WIDE = { width: 1000, height: 600 }

  test('clicking the right margin flips right, the left margin flips left', async ({ fb }) => {
    await fb.open({ pages: pages(8), clickToZoom: false }, WIDE)
    await fb.mouseClick(950, 300)
    await fb.advance(1100)
    expect(await fb.state()).toMatchObject({ page: 3 })
    await fb.mouseClick(50, 300)
    await fb.advance(1100)
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('zone cursor is pointer only when flipping that way is possible', async ({ fb }) => {
    await fb.open({ pages: pages(4) }, WIDE)
    const cursors = async () => [
      await fb.page.locator('#host .click-to-flip.left').evaluate((e) => (e as HTMLElement).style.cursor),
      await fb.page.locator('#host .click-to-flip.right').evaluate((e) => (e as HTMLElement).style.cursor),
    ]
    expect(await cursors()).toEqual(['auto', 'pointer'])
    await fb.flip('right')
    expect(await cursors()).toEqual(['pointer', 'auto'])
  })
})
