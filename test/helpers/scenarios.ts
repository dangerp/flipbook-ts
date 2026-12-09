import type { FlipbookHandle, Props } from './fixtures'

export const LANDSCAPE = { width: 800, height: 600 }
export const PORTRAIT = { width: 400, height: 600 }

/**
 * Put the book into a precise mid-flip state by dragging with the mouse and NOT releasing.
 * progress = |dx| / pageWidth, so dx = progress * pageWidth. Page width for the default
 * fixtures in an 800x600 / 400x600 viewport is 400px.
 */
export async function dragFlip(fb: FlipbookHandle, dir: 'left' | 'right', progress: number, opts: { pageWidth?: number; startX?: number; y?: number } = {}) {
  const { pageWidth = 400, y = 300 } = opts
  const startX = opts.startX ?? (dir === 'right' ? 600 : 200)
  const dx = Math.round(progress * pageWidth) * (dir === 'right' ? -1 : 1)
  await fb.mouseDrag([startX, y], [startX + dx, y], { release: false, steps: 4 })
  // flipStart() updates firstPage/secondPage two animation frames after the drag begins
  await fb.advance(48)
}

export async function releaseMouse(fb: FlipbookHandle) {
  await fb.page.mouse.up()
  await fb.tick()
}

/** Open + move N spreads forward with automatic flips. */
export async function openAt(fb: FlipbookHandle, props: Props, size = LANDSCAPE, flipsRight = 0) {
  await fb.open(props, size)
  for (let i = 0; i < flipsRight; i++) await fb.flip('right')
}
