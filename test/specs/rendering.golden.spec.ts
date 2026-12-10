/**
 * Golden-master rendering specs. Every snapshot is the full public DOM (class names + inline
 * styles) of the component: polygon matrices, z-indexes, lighting gradients, sizes, margins,
 * bounding box, centering. Recorded from the original Vue 3 build in Chromium and
 * frozen; the TypeScript library reproduces them numerically (UPDATE_GOLDEN=1 re-records, only on purpose).
 */
import { test, pages, pagesWithCover } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT, dragFlip, openAt } from '../helpers/scenarios'

test.describe('static layouts', () => {
  const cases: [string, Parameters<typeof pages>, object, { width: number; height: number }, number][] = [
    ['two-page first spread', [8], {}, LANDSCAPE, 0],
    ['two-page middle spread', [8], {}, LANDSCAPE, 1],
    ['two-page last odd page', [5], {}, LANDSCAPE, 2],
    ['single-page first', [8], {}, PORTRAIT, 0],
    ['single-page after one flip', [8], {}, PORTRAIT, 1],
    ['two-page scaled down to fit', [8], {}, { width: 600, height: 300 }, 0],
    ['two-page tall viewport letterboxed', [8], {}, { width: 1000, height: 900 }, 0],
    ['single-page wide margins', [8], { singlePage: true }, { width: 1000, height: 500 }, 0],
    ['centering disabled, cover', [8], { centering: false }, LANDSCAPE, 0],
    ['forwardDirection left two-page', [8], { forwardDirection: 'left' }, LANDSCAPE, 0],
    ['forwardDirection left two-page flipped', [8], { forwardDirection: 'left' }, LANDSCAPE, 1],
  ]
  for (const [name, [n], props, size, flips] of cases) {
    test(name, async ({ fb }) => {
      await openAt(fb, { pages: pages(n), ...props }, size, flips)
      await fb.expectSnapshot(name)
    })
  }

  test('null cover two-page: cover alone, centered', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
    await fb.expectSnapshot('null cover two-page cover')
  })
  test('null cover two-page: cover, centering disabled', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8), centering: false }, LANDSCAPE)
    await fb.expectSnapshot('null cover two-page cover no centering')
  })
  test('null cover two-page: after one flip', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
    await fb.flip('right')
    await fb.expectSnapshot('null cover two-page after flip')
  })
  test('null cover two-page: last page alone (even count)', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(4) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    await fb.expectSnapshot('null cover two-page last page')
  })
  test('landscape-shaped page images', async ({ fb }) => {
    await fb.open({ pages: pages(6, 'wide') }, LANDSCAPE)
    await fb.expectSnapshot('wide page images')
  })
  test('landscape-shaped page images, single page', async ({ fb }) => {
    await fb.open({ pages: pages(6, 'wide') }, { width: 500, height: 600 })
    await fb.expectSnapshot('wide page images single')
  })
})

test.describe('mid-flip geometry and lighting (drag-driven, exact progress)', () => {
  const progresses = [0.01, 0.1, 0.25, 0.4, 0.5, 0.6, 0.65, 0.75, 0.9, 1]
  const modes: [string, object, { width: number; height: number }, number, 'left' | 'right'][] = [
    ['2p right from first', {}, LANDSCAPE, 0, 'right'],
    ['2p left from middle', {}, LANDSCAPE, 1, 'left'],
    ['1p right', {}, PORTRAIT, 0, 'right'],
    ['1p left', {}, PORTRAIT, 1, 'left'],
    ['2p fwdleft left', { forwardDirection: 'left' }, LANDSCAPE, 0, 'left'],
    ['2p fwdleft right', { forwardDirection: 'left' }, LANDSCAPE, 1, 'right'],
    ['1p fwdleft left', { forwardDirection: 'left' }, PORTRAIT, 0, 'left'],
    ['1p fwdleft right', { forwardDirection: 'left' }, PORTRAIT, 1, 'right'],
  ]
  for (const [label, props, size, preFlips, dir] of modes) {
    for (const p of progresses) {
      test(`${label} @ ${p}`, async ({ fb }) => {
        // For forwardDirection left, "flip forward" is leftwards; openAt flips 'right', so go via the right API
        await fb.open({ pages: pages(10), ...props }, size)
        for (let i = 0; i < preFlips; i++) await fb.flip((props as { forwardDirection?: string }).forwardDirection === 'left' ? 'left' : 'right')
        const pageWidth = 400
        await dragFlip(fb, dir, p, { pageWidth })
        await fb.expectSnapshot(`${label} at ${p}`)
      })
    }
  }

  test('null cover 2p right from cover @ 0.3', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.3)
    await fb.expectSnapshot('null cover right at 0.3')
  })
  test('null cover 2p right from cover @ 0.8', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
    await dragFlip(fb, 'right', 0.8)
    await fb.expectSnapshot('null cover right at 0.8')
  })
  test('null cover 2p left back to cover @ 0.5', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(8) }, LANDSCAPE)
    await fb.flip('right')
    await dragFlip(fb, 'left', 0.5)
    await fb.expectSnapshot('null cover left at 0.5')
  })
  test('last odd page flipping back @ 0.4', async ({ fb }) => {
    await fb.open({ pages: pages(5) }, LANDSCAPE)
    await fb.flip('right')
    await fb.flip('right')
    await dragFlip(fb, 'left', 0.4)
    await fb.expectSnapshot('odd last page left at 0.4')
  })
})

test.describe('single-page mode with side margins (viewport wider than the page)', () => {
  // 600x600 viewport: single-page mode, 400px page, 100px margins either side
  const SQUARE = { width: 600, height: 600 }
  const modes: [string, object, number, 'left' | 'right', number][] = [
    ['1p margins right', {}, 0, 'right', 450],
    ['1p margins left', {}, 1, 'left', 150],
    ['1p margins fwdleft left', { forwardDirection: 'left' }, 0, 'left', 150],
    ['1p margins fwdleft right', { forwardDirection: 'left' }, 1, 'right', 450],
  ]
  for (const [label, props, pre, dir, startX] of modes) {
    for (const p of [0.3, 0.6, 0.9]) {
      test(`${label} @ ${p}`, async ({ fb }) => {
        await fb.open({ pages: pages(10), ...props }, SQUARE)
        for (let i = 0; i < pre; i++) await fb.flip((props as { forwardDirection?: string }).forwardDirection === 'left' ? 'left' : 'right')
        await dragFlip(fb, dir, p, { startX })
        await fb.expectSnapshot(`${label} at ${p}`)
      })
    }
  }
})

test.describe('lighting and polygon parameters', () => {
  const sweeps: [string, object][] = [
    ['ambient 0', { ambient: 0 }],
    ['ambient 1 (no shading)', { ambient: 1 }],
    ['ambient 0.8', { ambient: 0.8 }],
    ['gloss 0 (no specular)', { gloss: 0 }],
    ['gloss 1', { gloss: 1 }],
    ['ambient 0.2 gloss 0.3', { ambient: 0.2, gloss: 0.3 }],
    ['nPolygons 2', { nPolygons: 2 }],
    ['nPolygons 5', { nPolygons: 5 }],
    ['nPolygons 30', { nPolygons: 30 }],
    ['perspective 600', { perspective: 600 }],
    ['perspective 10000', { perspective: 10000 }],
  ]
  for (const [label, props] of sweeps) {
    for (const p of [0.2, 0.5, 0.8]) {
      test(`${label} @ ${p}`, async ({ fb }) => {
        await fb.open({ pages: pages(8), ...props }, LANDSCAPE)
        await dragFlip(fb, 'right', p)
        await fb.expectSnapshot(`${label} at ${p}`)
      })
    }
  }
})

test.describe('automatic flip animation (time-driven: easing and opacity)', () => {
  const times = [48, 100, 200, 300, 450, 500, 550, 700, 850, 950, 1000]
  for (const [label, size, pre] of [
    ['2p', LANDSCAPE, 0],
    ['1p', PORTRAIT, 0],
    ['1p after a flip', PORTRAIT, 1],
  ] as const) {
    for (const t of times) {
      test(`${label} flipRight, ${t}ms after call`, async ({ fb }) => {
        await fb.open({ pages: pages(8) }, size)
        for (let i = 0; i < pre; i++) await fb.flip('right')
        await fb.invoke('flipRight')
        await fb.advance(t)
        await fb.expectSnapshot(`${label} flipRight at ${t}ms`)
      })
    }
  }
  test('1p flipLeft mid-way', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, PORTRAIT)
    await fb.flip('right')
    await fb.invoke('flipLeft')
    await fb.advance(600)
    await fb.expectSnapshot('1p flipLeft at 600ms')
  })
  test('flipDuration 3000, 1500ms in', async ({ fb }) => {
    await fb.open({ pages: pages(8), flipDuration: 3000 }, LANDSCAPE)
    await fb.invoke('flipRight')
    await fb.advance(1500)
    await fb.expectSnapshot('long duration halfway')
  })
})
