/**
 * Golden-backed unit test: the mid-flip polygons recorded from the legacy component (in a real browser,
 * see test/__golden__/rendering.golden) must be reproduced by the pure geometry code, without any DOM.
 */
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { model } from '../test-support/model'
import type { Direction } from './types'
import { polygonData } from './geometry'

/** Walk up from here (works in the repo and in Stryker's sandbox copy) to find the recorded goldens. */
function findGoldens(): string {
  for (let d = __dirname; dirname(d) !== d; d = dirname(d)) {
    const candidate = join(d, 'test/__golden__/rendering.golden')
    if (existsSync(candidate)) return candidate
  }
  return ''
}
const DIR = findGoldens()
const LANDSCAPE = { viewWidth: 800, viewHeight: 600, displayedPages: 2 }
const PORTRAIT = { viewWidth: 400, viewHeight: 600, displayedPages: 1 }

const modes: [string, typeof LANDSCAPE, Direction, Direction][] = [
  ['2p-right-from-first', LANDSCAPE, 'right', 'right'],
  ['2p-left-from-middle', LANDSCAPE, 'right', 'left'],
  ['1p-right', PORTRAIT, 'right', 'right'],
  ['1p-left', PORTRAIT, 'right', 'left'],
  ['2p-fwdleft-left', LANDSCAPE, 'left', 'left'],
  ['2p-fwdleft-right', LANDSCAPE, 'left', 'right'],
  ['1p-fwdleft-left', PORTRAIT, 'left', 'left'],
  ['1p-fwdleft-right', PORTRAIT, 'left', 'right'],
]
const progresses: [string, number][] = [
  ['0-01', 0.01], ['0-1', 0.1], ['0-25', 0.25], ['0-4', 0.4], ['0-5', 0.5],
  ['0-6', 0.6], ['0-65', 0.65], ['0-75', 0.75], ['0-9', 0.9], ['1', 1],
]

const numbers = (s: string): number[] => (s.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number)
/** Alpha of every color stop; browsers write opaque colors as rgb() and clamp alpha to 1. */
const alphas = (s: string): number[] =>
  [...s.matchAll(/rgba?\(\s*\d+,\s*\d+,\s*\d+(?:,\s*([^)]+))?\)/g)].map((x) => Math.min(1, x[1] === undefined ? 1 : Number(x[1])))
const close = (a: number[], b: number[], abs: number, rel = 0): void => {
  expect(a).toHaveLength(b.length)
  a.forEach((x, i) => expect(Math.abs(x - b[i]!)).toBeLessThanOrEqual(Math.max(abs, rel * Math.abs(b[i]!))))
}

describe.skipIf(!DIR)('polygons match the recorded legacy goldens', () => {
  for (const [name, size, forwardDirection, direction] of modes) {
    for (const [suffix, progress] of progresses) {
      const file = join(DIR, `${name}-at-${suffix}.json`)
      it.skipIf(!existsSync(file))(`${name} @ ${progress}`, () => {
        const golden = JSON.parse(readFileSync(file, 'utf8')) as {
          polygons: { style: Record<string, string>; lighting: { backgroundImage: string } }[]
        }
        // (the 1p-right goldens start the drag outside the 400px viewport, so they recorded no flip at all)
        if (golden.polygons.length === 0) return
        const m = model({
          ...size,
          forwardDirection,
          flip: { progress, direction, frontImage: 'f', backImage: 'b', auto: false, opacity: 1 },
        })
        const { polygons } = polygonData(m)
        expect(polygons).toHaveLength(golden.polygons.length)
        polygons.forEach(([, , lighting, bgPos, transform, z], i) => {
          const g = golden.polygons[i]!
          close(numbers(transform), numbers(g.style['transform']!), 2e-4, 2e-5)
          expect(String(z)).toBe(g.style['z-index'])
          close(numbers(bgPos), numbers(g.style['background-position']!), 1e-3)
          close(alphas(lighting), alphas(g.lighting.backgroundImage), 0.006)
        })
      })
    }
  }
})
