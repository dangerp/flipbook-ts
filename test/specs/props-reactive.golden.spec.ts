/**
 * Props changed after mount must render exactly like the same props given at mount.
 * Reuses the goldens recorded in rendering.golden.spec.ts (never records its own).
 */
import { test, pages } from '../helpers/fixtures'
import { LANDSCAPE, dragFlip } from '../helpers/scenarios'

const FROM = 'rendering.golden'
const sweeps: [string, Record<string, unknown>][] = [
  ['ambient 0', { ambient: 0 }],
  ['ambient 1 (no shading)', { ambient: 1 }],
  ['gloss 0 (no specular)', { gloss: 0 }],
  ['gloss 1', { gloss: 1 }],
  ['nPolygons 5', { nPolygons: 5 }],
  ['perspective 600', { perspective: 600 }],
]
for (const [label, props] of sweeps) {
  test(`setProps(${label}) after mount == mounted with it`, async ({ fb }) => {
    await fb.open({ pages: pages(8) }, LANDSCAPE)
    await fb.setProps(props)
    await dragFlip(fb, 'right', 0.5)
    await fb.expectSnapshot(`${label} at 0.5`, undefined, FROM)
  })
}
