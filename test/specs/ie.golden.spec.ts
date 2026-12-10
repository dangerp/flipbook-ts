import { test, pages } from '../helpers/fixtures'
import { LANDSCAPE, dragFlip } from '../helpers/scenarios'

const TRIDENT = 'Mozilla/5.0 (Windows NT 10.0; WOW64; Trident/7.0; rv:11.0) like Gecko'

test('IE: mid-flip lighting (no gloss)', async ({ fb }) => {
  await fb.open({ pages: pages(8) }, { ...LANDSCAPE, userAgent: TRIDENT })
  await dragFlip(fb, 'right', 0.5)
  await fb.expectSnapshot('ie mid flip')
})
test('IE: zoomed state one frame in', async ({ fb }) => {
  await fb.open({ pages: pages(8) }, { ...LANDSCAPE, userAgent: TRIDENT })
  await fb.invoke('zoomIn', { pageX: 600, pageY: 150 })
  await fb.advance(32)
  await fb.expectSnapshot('ie zoom frame')
})
