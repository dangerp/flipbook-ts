import { describe, expect, it } from 'vitest'
import { model } from '../test-support/model'
import {
  boundingLeft, boundingRight, centerOffset, centerOffsetSmoothed, pageHeight, pageScale, pageWidth,
  polygonBgSize, polygonHeight, polygonWidth, scrollLeftLimited, scrollTopLimited, xMargin, yMargin,
} from './layout'

describe('page size', () => {
  it('fits two pages into the view, never scaling up', () => {
    expect(pageScale(model())).toBe(1)
    const small = model({ viewWidth: 400, viewHeight: 300 })
    expect(pageScale(small)).toBe(0.5)
    expect([pageWidth(small), pageHeight(small)]).toEqual([200, 300])
  })
  it('is 0 x 0 before the first image defines the size', () => {
    const m = model({ imageWidth: null, imageHeight: null })
    expect([pageWidth(m), pageHeight(m)]).toEqual([0, 0])
  })
  it('centers with margins', () => {
    const m = model({ viewWidth: 1000, viewHeight: 900 })
    expect([xMargin(m), yMargin(m)]).toEqual([100, 150])
  })
  it('polygon sizes', () => {
    const m = model()
    expect(polygonWidth(m)).toBe('41px') // ceil(400/10 + 1/zoom)
    expect(polygonHeight(m)).toBe('600px')
    expect(polygonBgSize(m)).toBe('400px 600px')
  })
})

describe('bounding box and centering', () => {
  it('two pages fill the view; the cover alone is centered', () => {
    expect([boundingLeft(model()), boundingRight(model())]).toEqual([0, 800])
    expect(centerOffset(model())).toBe(0)
    const cover = model({ pages: [null, 'a', 'b'], firstPage: 0, secondPage: 1 })
    expect([boundingLeft(cover), boundingRight(cover)]).toEqual([400, 800])
    expect(centerOffset(cover)).toBe(-200)
    expect(centerOffset({ ...cover, centering: false })).toBe(0)
  })
  it('flip extents widen the box (minX/maxX)', () => {
    const m = model({ minX: -50, maxX: 900 })
    expect([boundingLeft(m), boundingRight(m)]).toEqual([-50, 900])
  })
  it('single page uses the margins', () => {
    const m = model({ displayedPages: 1, viewWidth: 600, viewHeight: 600 })
    expect([boundingLeft(m), boundingRight(m)]).toEqual([100, 500])
  })
  it('smoothed offset rounds, null is 0', () => {
    expect(centerOffsetSmoothed({ currentCenterOffset: 2.5 })).toBe(3)
    expect(centerOffsetSmoothed({ currentCenterOffset: null })).toBe(0)
  })
})

describe('scroll limits', () => {
  it('clamp to the zoomed content', () => {
    const m = model({ zoom: 2, currentCenterOffset: 0, scrollLeft: 10_000, scrollTop: -5 })
    expect(scrollLeftLimited(m)).toBe(800) // (800 + 0) * 2 - 800
    expect(scrollTopLimited(m)).toBe(0)
  })
  it('content smaller than the view is centered, not scrollable', () => {
    const m = model({ zoom: 1, currentCenterOffset: 0, scrollLeft: 123 })
    expect(scrollLeftLimited(m)).toBe(0)
  })
})
