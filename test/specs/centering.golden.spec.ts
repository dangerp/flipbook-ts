import { test, pagesWithCover, pages } from '../helpers/fixtures'
import { LANDSCAPE } from '../helpers/scenarios'

test.describe('center-offset easing frames (cover -> spread)', () => {
  for (const frames of [1, 2, 5, 10, 20, 40]) {
    test(`${frames} frames after the flip ends`, async ({ fb }) => {
      await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
      await fb.flip('right', 1100)
      await fb.advance(16 * frames, { settle: false })
      await fb.expectSnapshot(`cover to spread +${frames} frames`)
    })
  }
  test('spread -> last odd page: easing mid-way', async ({ fb }) => {
    await fb.open({ pages: pages(5) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right', 1100)
    await fb.advance(16 * 10, { settle: false })
    await fb.expectSnapshot('odd last page +10 frames')
  })
})
