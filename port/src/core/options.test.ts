import { describe, expect, it } from 'vitest'
import { resolveOptions, validateOptions } from './options'

describe('resolveOptions', () => {
  it('fills the legacy defaults', () => {
    const o = resolveOptions({ pages: [] })
    expect(o).toMatchObject({
      flipDuration: 1000, zoomDuration: 500, zooms: [1, 2, 4], perspective: 2400, nPolygons: 10,
      ambient: 0.4, gloss: 0.6, swipeMin: 3, singlePage: false, forwardDirection: 'right',
      centering: true, startPage: null, clickToZoom: true, dragToFlip: true, wheel: 'scroll',
    })
  })
  it('treats null as a value and undefined as missing', () => {
    expect(resolveOptions({ zooms: null }).zooms).toBeNull()
    expect(resolveOptions({ zooms: undefined }).zooms).toEqual([1, 2, 4])
  })
  it('never shares default arrays between calls', () => {
    expect(resolveOptions({}).zooms).not.toBe(resolveOptions({}).zooms)
  })
})

describe('validateOptions', () => {
  it('requires pages only when asked', () => {
    expect(validateOptions({})).toHaveLength(1)
    expect(validateOptions({}, { required: false })).toEqual([])
  })
  it('reports wrong types', () => {
    expect(validateOptions({ pages: [], flipDuration: 'x' as never, forwardDirection: 'up' as never })).toHaveLength(2)
  })
})
