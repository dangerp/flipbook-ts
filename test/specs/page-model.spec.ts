import { test, expect, pages, pagesWithCover } from '../helpers/fixtures'

// Terminology: "two-page mode" = viewport wider than tall (and !singlePage); else "single-page mode".
const LANDSCAPE = { width: 800, height: 600 }
const PORTRAIT = { width: 400, height: 600 }

test.describe('numPages / page', () => {
  test('plain pages: numPages = pages.length, page starts at 1', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ numPages: 6, page: 1 })
  })

  test('leading null cover is not counted in numPages', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(5) }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ numPages: 5, page: 1 })
  })

  test('empty pages array does not throw and reports zero pages', async ({ fb }) => {
    await fb.open({ pages: [] }, { ...LANDSCAPE, settle: false })
    const s = await fb.state()
    expect(s.numPages).toBe(0)
    expect(s.canFlipLeft).toBe(false)
    expect(s.canFlipRight).toBe(false)
    expect(await fb.fixedPages.count()).toBe(0)
  })
})

test.describe('which pages are displayed', () => {
  test('two-page mode shows pages 1 and 2', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg', '/fixtures/pages/page-02.svg'])
  })

  test('single-page mode shows only page 1', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, PORTRAIT)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
  })

  test('two-page mode with null cover shows the cover alone, on the right', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    const [style] = await fb.fixedPages.evaluateAll((els) => els.map((e) => (e as HTMLElement).style.left))
    expect(style).toBe('400px') // right half: viewWidth / 2
  })

  test('single-page mode with null cover skips the null and shows page 1', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, PORTRAIT)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    expect(await fb.state()).toMatchObject({ page: 1, numPages: 6, canFlipLeft: false })
  })

  test('singlePage prop forces single-page mode on a landscape viewport', async ({ fb }) => {
    await fb.open({ pages: pages(6), singlePage: true }, LANDSCAPE)
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
  })

  test('singlePage can be toggled after mount (takes effect on next resize)', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.setProps({ singlePage: true })
    // displayedPages is only recomputed in onResize
    expect(await fb.fixedSrcs()).toHaveLength(2)
    await fb.setSize(800, 600)
    expect(await fb.fixedSrcs()).toHaveLength(1)
  })

  test('square viewport (width == height) is single-page mode', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, { width: 600, height: 600 })
    expect(await fb.fixedSrcs()).toHaveLength(1)
  })

  test('last page of an odd-length book is displayed alone on the left', async ({ fb }) => {
    await fb.open({ pages: pages(5) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-05.svg'])
    expect(await fb.state()).toMatchObject({ page: 5, canFlipRight: false, canFlipLeft: true })
  })
})

test.describe('startPage', () => {
  test('startPage in single-page mode opens that page', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 4 }, PORTRAIT)
    expect(await fb.state()).toMatchObject({ page: 4 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-04.svg'])
  })

  test('characterization: startPage in two-page mode is NOT snapped to a spread boundary', async ({ fb }) => {
    // onResize snaps currentPage to even *before* goToPage(startPage) runs in mounted(),
    // so an even startPage yields an odd currentPage and a misaligned spread (4|5).
    await fb.open({ pages: pages(8), startPage: 4 }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 4 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-04.svg', '/fixtures/pages/page-05.svg'])
  })

  test('startPage = 3 in two-page mode opens the 3|4 spread', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 3 }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 3 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg', '/fixtures/pages/page-04.svg'])
  })

  test('startPage = 1 changes nothing', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 1 }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('startPage with null cover (single-page mode): page numbers skip the null', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8), startPage: 3 }, PORTRAIT)
    expect(await fb.state()).toMatchObject({ page: 3, numPages: 8 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg'])
  })

  test('startPage = 1 with null cover in two-page mode stays on the cover', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8), startPage: 1 }, LANDSCAPE)
    expect(await fb.state()).toMatchObject({ page: 1 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
  })

  test('changing startPage after mount navigates (no animation)', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.setProps({ startPage: 5 })
    await fb.settle()
    expect(await fb.state()).toMatchObject({ page: 5 })
    expect(await fb.events()).toEqual([])
  })

  test('startPage equal to the current page is a no-op', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.setProps({ startPage: 1 })
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('startPage = null is a no-op', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 3 }, PORTRAIT)
    await fb.setProps({ startPage: null })
    expect(await fb.state()).toMatchObject({ page: 3 })
  })
})

test.describe('resize', () => {
  test('landscape -> portrait keeps the current page, shows one page', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.flip('right') // currentPage 2
    await fb.setSize(400, 600)
    expect(await fb.state()).toMatchObject({ page: 3 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg'])
  })

  test('portrait -> landscape snaps the current page down to an even index', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 4 }, PORTRAIT) // currentPage = 3
    await fb.setSize(800, 600)
    expect(await fb.state()).toMatchObject({ page: 3 }) // currentPage 2 -> page 3
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg', '/fixtures/pages/page-04.svg'])
  })

  test('portrait with null cover and page 1 -> landscape returns to the cover spread', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, PORTRAIT) // fixFirstPage: currentPage 0 -> 1
    await fb.setSize(800, 600) // &= ~1 -> 0
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
    expect(await fb.state()).toMatchObject({ page: 1 })
  })

  test('landscape with null cover -> portrait advances past the null', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    await fb.setSize(400, 600)
    expect(await fb.state()).toMatchObject({ page: 1, canFlipLeft: false })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-01.svg'])
  })

  test('resize scales pages down to fit and never up beyond natural size', async ({ fb }) => {
    await fb.open({ pages: pages(4) }, { width: 800, height: 600 })
    let s = await fb.snapshot()
    expect(s.fixedPages![0].style).toMatchObject({ width: '400px', height: '600px' })
    await fb.setSize(400, 300) // scale 0.5 limited by height (300/600) and width (200/400)
    s = await fb.snapshot()
    expect(s.fixedPages![0].style).toMatchObject({ width: '200px', height: '300px' })
    await fb.setSize(2000, 1500) // would scale up, but capped at 1
    s = await fb.snapshot()
    expect(s.fixedPages![0].style).toMatchObject({ width: '400px', height: '600px' })
  })
})

test.describe('pages prop changes', () => {
  test('replacing pages updates what is displayed', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.setProps({ pages: pages(6, 'wide').reverse() })
    await fb.settle()
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/wide-06.svg', '/fixtures/pages/wide-05.svg'])
  })

  test('pages provided empty then filled later (async loading)', async ({ fb }) => {
    await fb.open({ pages: [] }, { ...LANDSCAPE, settle: false })
    await fb.setProps({ pages: pages(6) })
    await fb.settle()
    expect(await fb.state()).toMatchObject({ numPages: 6, page: 1 })
    expect(await fb.fixedSrcs()).toHaveLength(2)
  })

  test('pages filled later with null cover and startPage > 1 advances past the cover', async ({ fb }) => {
    // watcher: if pages went from empty to non-empty and startPage > 1 and pages[0] == null -> currentPage++
    await fb.open({ pages: [], startPage: 3 }, { ...PORTRAIT, settle: false })
    await fb.setProps({ pages: pagesWithCover(6) })
    await fb.settle()
    // startPage 3 was applied while pages was empty (currentPage 2); the watcher then skips the null.
    expect(await fb.state()).toMatchObject({ numPages: 6, page: 3 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-03.svg'])
  })

  test('pages filled later with null cover and startPage = 2', async ({ fb }) => {
    await fb.open({ pages: [], startPage: 2 }, { ...PORTRAIT, settle: false })
    await fb.setProps({ pages: pagesWithCover(6) })
    await fb.settle()
    expect(await fb.state()).toMatchObject({ numPages: 6, page: 2 })
    expect(await fb.fixedSrcs()).toEqual(['/fixtures/pages/page-02.svg'])
  })

  test('characterization: shrinking pages below the current page does not crash and shows nothing', async ({ fb }) => {
    await fb.open({ pages: pages(8), startPage: 7 }, PORTRAIT)
    await fb.setProps({ pages: pages(3) })
    await fb.settle()
    expect(await fb.state()).toMatchObject({ page: 7, numPages: 3, canFlipLeft: false, canFlipRight: false })
    expect(await fb.fixedSrcs()).toEqual([])
  })
})

test.describe('lifecycle', () => {
  test('unmount removes the DOM and later resizes do not throw', async ({ fb }) => {
    await fb.open({ pages: pages(4) }, LANDSCAPE)
    await fb.unmount()
    expect(await fb.page.locator('#host .viewport').count()).toBe(0)
    await fb.page.evaluate(() => window.dispatchEvent(new Event('resize')))
  })
})
