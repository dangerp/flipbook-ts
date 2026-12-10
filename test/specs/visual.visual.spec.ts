/**
 * Pixel comparisons of the rendered component (Chromium). Recorded from the original Vue build on
 * the developer's OS/browser; re-record with `bin/test --update-snapshots` when the
 * rendering environment changes (they are platform-specific by nature).
 */
import { test, expect, pages, pagesWithCover } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT, dragFlip } from '../helpers/scenarios'

const shot = { maxDiffPixelRatio: 0.002, threshold: 0.15, animations: 'disabled' as const }

test('first spread', async ({ fb }) => {
  await fb.open({ pages: pages(8) }, LANDSCAPE)
  await expect(fb.host).toHaveScreenshot('first-spread.png', shot)
})
test('cover only (centered)', async ({ fb }) => {
  await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
  await expect(fb.host).toHaveScreenshot('cover.png', shot)
})
for (const p of [0.25, 0.5, 0.75]) {
  test(`two-page flip at ${p}`, async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', p)
    await expect(fb.host).toHaveScreenshot(`flip-2p-${p}.png`, shot)
  })
}
test('two-page flip backwards at 0.5', async ({ fb }) => {
  await fb.open({ pages: pages(8) }, LANDSCAPE)
  await fb.flip('right')
  await dragFlip(fb, 'left', 0.5)
  await expect(fb.host).toHaveScreenshot('flip-2p-left-0.5.png', shot)
})
test('single-page flip at 0.5 (blank back face)', async ({ fb }) => {
  await fb.open({ pages: pages(8) }, PORTRAIT)
  await dragFlip(fb, 'right', 0.5)
  await expect(fb.host).toHaveScreenshot('flip-1p-0.5.png', shot)
})
test('no ambient shading, strong gloss', async ({ fb }) => {
  await fb.open({ pages: pages(8), ambient: 1, gloss: 1 }, LANDSCAPE)
  await dragFlip(fb, 'right', 0.4)
  await expect(fb.host).toHaveScreenshot('flip-gloss.png', shot)
})
test('deep shadows, no gloss', async ({ fb }) => {
  await fb.open({ pages: pages(8), ambient: 0, gloss: 0 }, LANDSCAPE)
  await dragFlip(fb, 'right', 0.4)
  await expect(fb.host).toHaveScreenshot('flip-shadow.png', shot)
})
test('zoomed 2x with hi-res images', async ({ fb }) => {
  await fb.open({ pages: pages(8), pagesHiRes: pages(8, 'hires') }, LANDSCAPE)
  await fb.invoke('zoomIn', { pageX: 600, pageY: 150 })
  await fb.advance(600)
  await expect(fb.host).toHaveScreenshot('zoom-2x.png', shot)
})
test('forwardDirection left mid flip', async ({ fb }) => {
  await fb.open({ pages: pages(8), forwardDirection: 'left' }, LANDSCAPE)
  await dragFlip(fb, 'left', 0.5)
  await expect(fb.host).toHaveScreenshot('flip-rtl.png', shot)
})
