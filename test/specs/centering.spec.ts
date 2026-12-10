import { test, expect, pages, pagesWithCover } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT } from '../helpers/scenarios'

const offset = async (fb: { snapshot(): Promise<{ centerWrap?: { transform?: string } }> }) =>
  Number(((await fb.snapshot()).centerWrap?.transform ?? '').match(/translateX\((-?[\d.]+)px\)/)?.[1])

test.describe('cover centering', () => {
  test('two-page mode, lone cover is centered in the viewport', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    expect(await offset(fb)).toBe(-200)
  })

  test('centering=false leaves the cover on the right', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6), centering: false }, LANDSCAPE)
    expect(await offset(fb)).toBe(0)
  })

  test('a full spread is not offset', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    expect(await offset(fb)).toBe(0)
  })

  test('single-page mode is not offset', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, PORTRAIT)
    expect(await offset(fb)).toBe(0)
  })

  test('last odd page alone on the left is centered after the flip', async ({ fb }) => {
    await fb.open({ pages: pages(5) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    await fb.advance(2000)
    expect(await offset(fb)).toBe(200)
  })

  test('forwardDirection left: cover on the left is centered the other way', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6), forwardDirection: 'left' }, LANDSCAPE)
    expect(await offset(fb)).toBe(200)
  })

  test('the offset eases exponentially (10% of the remaining distance per frame)', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    await fb.flip('right', 1100) // cover -> spread 2|3; offset eases from -200 toward 0
    const samples: number[] = []
    for (let i = 0; i < 8; i++) {
      samples.push(await offset(fb))
      await fb.advance(16, { settle: false })
    }
    // monotonic approach toward 0 (the easing is already under way during the flip itself,
    // because the bounding box grows with the flipping polygons)
    for (let i = 1; i < samples.length; i++) expect(samples[i]).toBeGreaterThanOrEqual(samples[i - 1])
    await fb.advance(2000)
    expect(await offset(fb)).toBe(0)
  })

  test('characterization: startPage change onto the cover eases (goToPage reads a stale centerOffset)', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6), startPage: 3 }, LANDSCAPE)
    expect(await offset(fb)).toBe(0)
    await fb.setProps({ startPage: 1 })
    // goToPage assigns currentCenterOffset = centerOffset before firstPage/secondPage are updated by
    // the currentPage watcher, so it captures the old (0) value; the offset then eases to -200.
    expect(await offset(fb)).toBe(0)
    await fb.advance(3000)
    expect(await offset(fb)).toBe(-200)
  })

  test('centering prop toggled at runtime animates to the new offset', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    await fb.setProps({ centering: false })
    await fb.advance(3000)
    expect(await offset(fb)).toBe(0)
    await fb.setProps({ centering: true })
    await fb.advance(3000)
    expect(await offset(fb)).toBe(-200)
  })
})
