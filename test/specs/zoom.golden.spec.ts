import { test, pages, pagesWithCover } from '../helpers/fixtures'
import { LANDSCAPE, PORTRAIT } from '../helpers/scenarios'

const WIDE = { width: 1000, height: 600 }

test.describe('zoom animation frames', () => {
  for (const t of [16, 100, 250, 400, 500]) {
    test(`zooming 1 -> 2, ${t}ms in`, async ({ fb }) => {
      await fb.open({ pages: pages(6) }, LANDSCAPE)
      await fb.invoke('zoomIn', { pageX: 600, pageY: 150 })
      await fb.advance(t)
      await fb.expectSnapshot(`zoom in at ${t}ms`)
    })
  }
  test('zooming 2 -> 1 mid-way', async ({ fb }) => {
    await fb.open({ pages: pages(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.invoke('zoomOut', { pageX: 200, pageY: 200 })
    await fb.advance(250)
    await fb.expectSnapshot('zoom out midway')
  })
})

test.describe('zoomed resting states', () => {
  const cases: [string, object, { width: number; height: number }, { pageX: number; pageY: number } | undefined, number][] = [
    ['2x centered', {}, LANDSCAPE, undefined, 1],
    ['4x centered', {}, LANDSCAPE, undefined, 2],
    ['2x top-left focal', {}, LANDSCAPE, { pageX: 10, pageY: 10 }, 1],
    ['2x bottom-right focal', {}, LANDSCAPE, { pageX: 790, pageY: 590 }, 1],
    ['4x focal 300,200', {}, LANDSCAPE, { pageX: 300, pageY: 200 }, 2],
    ['2x wide viewport clamp left', {}, WIDE, { pageX: 0, pageY: 0 }, 1],
    ['2x wide viewport clamp right', {}, WIDE, { pageX: 1000, pageY: 600 }, 1],
    ['single page 2x', {}, PORTRAIT, undefined, 1],
    ['1.2x smaller than viewport is centered', { zooms: [1, 1.2] }, { width: 1200, height: 800 }, undefined, 1],
    ['1.2x smaller than viewport, focal top-left', { zooms: [1, 1.2] }, { width: 1200, height: 800 }, { pageX: 0, pageY: 0 }, 1],
    ['1.2x smaller than viewport, focal bottom-right', { zooms: [1, 1.2] }, { width: 1200, height: 800 }, { pageX: 1200, pageY: 800 }, 1],
    ['initial zoom 1.5', { zooms: [1.5, 3] }, LANDSCAPE, undefined, 0],
  ]
  for (const [name, props, size, focal, steps] of cases) {
    test(name, async ({ fb }) => {
      await fb.open({ pages: pages(6), ...props }, size)
      for (let i = 0; i < steps; i++) {
        await fb.invoke('zoomIn', i === steps - 1 ? focal : undefined)
        await fb.advance(600)
      }
      await fb.expectSnapshot(name)
    })
  }

  test('2x with hi-res', async ({ fb }) => {
    await fb.open({ pages: pages(6), pagesHiRes: pages(6, 'hires') }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.expectSnapshot('2x hires')
  })
  test('2x on a null-cover first page (centered cover)', async ({ fb }) => {
    await fb.open({ pages: pagesWithCover(6) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.expectSnapshot('2x cover')
  })
  test('2x then flip, mid-flip snapshot', async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.invoke('zoomIn')
    await fb.advance(600)
    await fb.invoke('flipRight')
    await fb.advance(500)
    await fb.expectSnapshot('2x mid flip')
  })
})
