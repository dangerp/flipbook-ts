import { test, expect, pages } from '../helpers/fixtures'

const LANDSCAPE = { width: 800, height: 600 }
const WIDE = { width: 1000, height: 600 } // 100px margins around an 800px book
const scaleOf = async (fb: { snapshot(): Promise<{ container?: { transform?: string } }> }) =>
  Number(((await fb.snapshot()).container?.transform ?? '').match(/scale\((.*)\)/)?.[1])

test.describe('zoomIn / zoomOut', () => {
  test('default zooms [1, 2, 4]: step up and down with events', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ canZoomIn: true, canZoomOut: false })
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await scaleOf(fb)).toBe(2)
    expect(await fb.state()).toMatchObject({ canZoomIn: true, canZoomOut: true })
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await scaleOf(fb)).toBe(4)
    expect(await fb.state()).toMatchObject({ canZoomIn: false, canZoomOut: true })
    await fb.invoke('zoomOut')
    await fb.advance(600)
    await fb.invoke('zoomOut')
    await fb.advance(600)
    expect(await scaleOf(fb)).toBe(1)
    expect(await fb.state()).toMatchObject({ canZoomIn: true, canZoomOut: false })
    expect((await fb.events()).map((e) => [e.name, e.args])).toEqual([
      ['zoom-start', [2]], ['zoom-end', [2]],
      ['zoom-start', [4]], ['zoom-end', [4]],
      ['zoom-start', [2]], ['zoom-end', [2]],
      ['zoom-start', [1]], ['zoom-end', [1]],
    ])
  })

  test('zoom-start fires immediately, zoom-end after zoomDuration', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    const t0 = await fb.now()
    await fb.invoke('zoomIn')
    expect((await fb.events()).map((e) => e.name)).toEqual(['zoom-start'])
    await fb.advance(600)
    const [start, end] = await fb.events()
    expect(start.t).toBe(t0)
    expect(end.t - start.t).toBeGreaterThanOrEqual(500)
    expect(end.t - start.t).toBeLessThanOrEqual(532)
  })

  test('zoomDuration prop', async ({ fb }) => {
    await fb.open({ pages: pages(6), zoomDuration: 100 }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(160)
    const [start, end] = await fb.events()
    expect(end.t - start.t).toBeGreaterThanOrEqual(100)
    expect(end.t - start.t).toBeLessThanOrEqual(132)
  })

  test('while zooming: zooming class set, canZoom flags false, further zoom calls ignored', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(250)
    expect(await fb.state()).toMatchObject({ canZoomIn: false, canZoomOut: false })
    expect(await fb.classes('#host .viewport')).toContain('zoom')
    const mid = await scaleOf(fb)
    expect(mid).toBeGreaterThan(1.2)
    expect(mid).toBeLessThan(1.8)
    await fb.invoke('zoomIn')
    await fb.invoke('zoomOut')
    await fb.advance(400)
    expect(await scaleOf(fb)).toBe(2)
    expect((await fb.events()).map((e) => e.name)).toEqual(['zoom-start', 'zoom-end'])
  })

  test('zoomOut at zoom 1 and zoomIn at max zoom are no-ops', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: [1, 2] }, LANDSCAPE)
    await fb.invoke('zoomOut')
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect((await fb.events()).map((e) => e.name)).toEqual(['zoom-start', 'zoom-end'])
  })

  test('viewport has "zoom" class only when zoomed or zooming', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.classes('#host .viewport')).not.toContain('zoom')
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.classes('#host .viewport')).toContain('zoom')
    await fb.invoke('zoomOut')
    await fb.advance(600)
    expect(await fb.classes('#host .viewport')).not.toContain('zoom')
  })
})

test.describe('zooms prop', () => {
  test('custom list', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: [1, 3] }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await scaleOf(fb)).toBe(3)
    expect(await fb.state()).toMatchObject({ canZoomIn: false, canZoomOut: true })
  })

  test('first entry is the initial zoom, even if > 1', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: [1.5, 2.5] }, LANDSCAPE)
    expect(await scaleOf(fb)).toBe(1.5)
    expect(await fb.state()).toMatchObject({ canZoomIn: true, canZoomOut: false })
    expect(await fb.classes('#host .viewport')).toContain('zoom')
  })

  test('null disables zooming', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: null }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ canZoomIn: false, canZoomOut: false })
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.events()).toEqual([])
  })

  test('[1] disables zooming', async ({ fb }) => {
    await fb.open({ pages: pages(6), zooms: [1] }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ canZoomIn: false, canZoomOut: false })
  })
})

test.describe('zoom focal point and scroll limits', () => {
  test('without zoomAt, zooms around the viewport center', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    const v = await fb.snapshot()
    expect([v.viewport!.scrollLeft, v.viewport!.scrollTop]).toEqual([400, 300])
  })

  test('zoomAt keeps the given point fixed', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn', { pageX: 600, pageY: 150 })
    await fb.advance(600)
    const v = await fb.snapshot()
    expect([v.viewport!.scrollLeft, v.viewport!.scrollTop]).toEqual([600, 150])
  })

  test('scroll is clamped to the book bounds (left margin)', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, WIDE)
    await fb.invoke('zoomIn', { pageX: 0, pageY: 0 })
    await fb.advance(600)
    const v = await fb.snapshot()
    expect(v.viewport!.scrollLeft).toBe(200) // boundingLeft (100) * zoom (2)
    expect(v.viewport!.scrollTop).toBe(0)
  })

  test('scroll is clamped to the book bounds (bottom right)', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, WIDE)
    await fb.invoke('zoomIn', { pageX: 1000, pageY: 600 })
    await fb.advance(600)
    const v = await fb.snapshot()
    expect(v.viewport!.scrollLeft).toBe(800) // boundingRight (900) * zoom (2) - viewWidth (1000)
    expect(v.viewport!.scrollTop).toBeGreaterThanOrEqual(599) // wanted 600 (pageHeight*zoom - viewHeight); browser may clamp by 1px
    expect(v.viewport!.scrollTop).toBeLessThanOrEqual(600)
  })

  test('zoomed out content is not scrollable', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.invoke('zoomOut')
    await fb.advance(600)
    const v = await fb.snapshot()
    expect([v.viewport!.scrollLeft, v.viewport!.scrollTop]).toEqual([0, 0])
  })
})

test.describe('hi-res images (pagesHiRes)', () => {
  const props = () => ({ pages: pages(6), pagesHiRes: pages(6, 'hires') })

  test('normal images at zoom 1; hi-res once zoomed in and settled', async ({ fb }) => {
    await fb.open(props(), LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg', '/fixtures/pages/page-02.svg'])
    await fb.invoke('zoomIn')
    await fb.advance(250)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg', '/fixtures/pages/page-02.svg']) // still zooming
    await fb.advance(350)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/hires-01.svg', '/fixtures/pages/hires-02.svg'])
    await fb.invoke('zoomOut')
    await fb.advance(600)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg', '/fixtures/pages/page-02.svg'])
  })

  test('hi-res images of the displayed pages are preloaded when zoom starts', async ({ fb }) => {
    const urls: string[] = []
    fb.page.on('request', (r) => urls.push(new URL(r.url()).pathname))
    await fb.open(props(), LANDSCAPE)
    expect(urls.filter((u) => u.includes('hires'))).toEqual([])
    await fb.invoke('zoomIn')
    await fb.tick()
    await fb.settle()
    expect(urls.filter((u) => u.includes('hires')).sort()).toEqual(['/fixtures/pages/hires-01.svg', '/fixtures/pages/hires-02.svg'])
  })

  test('pages without a hi-res entry fall back to the normal image', async ({ fb }) => {
    const hi = pages(6, 'hires')
    hi[1] = '' as unknown as string
    await fb.open({ pages: pages(6), pagesHiRes: hi }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/hires-01.svg', '/fixtures/pages/page-02.svg'])
  })

  test('flipping while zoomed shows hi-res images of the new spread', async ({ fb }) => {
    await fb.open(props(), LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.flip('right')
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/hires-03.svg', '/fixtures/pages/hires-04.svg'])
  })
})
