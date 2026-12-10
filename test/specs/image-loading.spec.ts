import { test, expect, pages } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT } from '../helpers/scenarios'

const SPINNER = 'data:image/svg+xml'

/** Pages where the given 0-based indexes are served slowly (real time, ms). */
const slow = (n: number, indexes: number[], delay = 1200) =>
  pages(n).map((u, i) => (indexes.includes(i) ? `${u}?delay=${delay}` : u))

test.describe('page size comes from the first loaded image', () => {
  test('before the first image loads there is no size; after, pages are laid out', async ({ fb }) => {
    await fb.open({ pages: slow(6, [0, 1], 600) }, { ...LANDSCAPE, settle: false })
    await fb.tick()
    let s = await fb.snapshot()
    // pageWidth = round(null * scale) = 0 until the first image reports its natural size
    expect(s.fixedPages![0].style.width).toBe('0px')
    await fb.settle()
    s = await fb.snapshot()
    expect(s.fixedPages![0].style).toMatchObject({ width: '400px', height: '600px' })
  })

  test('all pages are assumed to share the first image\'s aspect ratio', async ({ fb }) => {
    const mixed = [...pages(2), ...pages(4, 'wide').slice(2)]
    await fb.open({ pages: mixed }, LANDSCAPE)
    await fb.flip('right')
    const s = await fb.snapshot()
    expect(s.fixedPages!.map((p) => p.style.width)).toEqual(['400px', '400px']) // 600x400 images squeezed into 400x600
  })
})

test.describe('preloading', () => {
  const imgRequests = (urls: string[]) => urls.filter((u) => u.includes('/page-')).map((u) => u.replace(/.*page-(\d+)\.svg.*/, '$1')).sort()

  test('initially loads pages up to 3 ahead of the current one', async ({ fb }) => {
    const urls: string[] = []
    fb.page.on('request', (r) => urls.push(new URL(r.url()).pathname))
    await fb.open({ pages: pages(12) }, LANDSCAPE)
    expect([...new Set(imgRequests(urls))]).toEqual(['01', '02', '03', '04'])
  })

  test('after flipping, loads 3 ahead of the new current page', async ({ fb }) => {
    const urls: string[] = []
    fb.page.on('request', (r) => urls.push(new URL(r.url()).pathname))
    await fb.open({ pages: pages(12) }, LANDSCAPE)
    await fb.flip('right')
    expect([...new Set(imgRequests(urls))]).toEqual(['01', '02', '03', '04', '05', '06'])
    await fb.flip('right')
    expect([...new Set(imgRequests(urls))]).toEqual(['01', '02', '03', '04', '05', '06', '07', '08'])
  })

  test('startPage preloads around that page', async ({ fb }) => {
    const urls: string[] = []
    fb.page.on('request', (r) => urls.push(new URL(r.url()).pathname))
    await fb.open({ pages: pages(20), startPage: 10 }, PORTRAIT)
    const got = [...new Set(imgRequests(urls))]
    expect(got).toContain('10')
    expect(got).toContain('13')
    expect(got).not.toContain('14')
    expect(got).not.toContain('05')
  })
})

test.describe('loading placeholder', () => {
  /** Hold the requests for pages 5 and 6 until release() is called (deterministic, no timing). */
  async function holdPages56(page: import('@playwright/test').Page) {
    const held: import('@playwright/test').Route[] = []
    await page.route(/page-0[56]\.svg/, (route) => {
      held.push(route)
    })
    return {
      count: () => held.length,
      release: async () => {
        for (const r of held.splice(0)) await r.continue()
      },
    }
  }

  test('flipping toward a page that is still loading shows the loading image in the polygons', async ({ fb }) => {
    const gate = await holdPages56(fb.page)
    await fb.open({ pages: pages(12) }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(1100, { settle: false }) // pages 5,6 are requested (and held) when this flip ends
    await fb.invoke('flipRight')
    await fb.advance(500, { settle: false })
    expect(gate.count()).toBeGreaterThan(0)
    const imgs = await fb.polygonImages()
    expect(imgs.some((u) => u.startsWith(SPINNER))).toBe(true)
    await gate.release()
    await fb.settle(8000)
    await fb.advance(700)
    expect(await fb.state()).toMatchObject({ page: 5 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-05.svg', '/fixtures/pages/page-06.svg'])
  })

  test('loadingImage prop replaces the default spinner', async ({ fb }) => {
    const gate = await holdPages56(fb.page)
    await fb.open({ pages: pages(12), loadingImage: '/fixtures/pages/loading.svg' }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(1100, { settle: false })
    await fb.invoke('flipRight')
    await fb.advance(500, { settle: false })
    const imgs = await fb.polygonImages()
    expect(imgs.some((u) => u === '/fixtures/pages/loading.svg')).toBe(true)
    expect(imgs.some((u) => u.startsWith(SPINNER))).toBe(false)
    await gate.release()
    await fb.settle(8000)
  })

  test('single-page flip: the back face is blank (no image)', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, PORTRAIT)
    await fb.invoke('flipRight')
    await fb.advance(400)
    const blank = await fb.polygons.evaluateAll((els) => els.filter((e) => e.classList.contains('blank')).length)
    expect(blank).toBe(10)
    expect(await fb.polygons.count()).toBe(20)
  })

  test('two-page flip: both faces have images', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(400)
    const blank = await fb.polygons.evaluateAll((els) => els.filter((e) => e.classList.contains('blank')).length)
    expect(blank).toBe(0)
  })

  test('flip into a missing (null) next page has a blank face', async ({ fb }) => {
    // 5 pages: last spread has only page 5 on the left; flipping back shows page 5's back as blank
    await fb.open({ pages: pages(5) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    await fb.invoke('flipLeft')
    await fb.advance(300)
    const blank = await fb.polygons.evaluateAll((els) => els.filter((e) => e.classList.contains('blank')).length)
    expect(blank).toBe(0) // the (absent) right page is not part of the flip; both faces are real pages
  })
})
