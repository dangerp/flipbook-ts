import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

const NUM = /-?\d+(?:\.\d+)?(?:e[+-]?\d+)?/gi

export interface Tolerance {
  abs: number
  rel: number
}
export type ToleranceSpec = Tolerance | ((path: string) => Tolerance)

/**
 * Browsers re-serialize inline styles: matrix3d() keeps ~6 significant digits and rgba()
 * alpha is quantized to 1/255. A numerically identical port can therefore land one rounding
 * step away, so tolerances are sized to that quantization (and no looser):
 *  - lighting gradients: 0.006 absolute (alpha step is 0.0039)
 *  - everything else: 2e-4 absolute / 2e-5 relative (6 significant digits)
 */
export const DEFAULT_TOLERANCE: ToleranceSpec = (path) =>
  path.includes('.lighting.') ? { abs: 0.006, rel: 0 } : { abs: 2e-4, rel: 2e-5 }

function numbersClose(a: number, b: number, tol: Tolerance) {
  const d = Math.abs(a - b)
  return d <= tol.abs || d <= tol.rel * Math.max(Math.abs(a), Math.abs(b))
}

/** Deep compare; every number embedded in any string is compared with tolerance. */
export function diff(actual: unknown, expected: unknown, spec: ToleranceSpec = DEFAULT_TOLERANCE, path = '$', out: string[] = []) {
  if (out.length > 30) return out
  const tol = typeof spec === 'function' ? spec(path) : spec
  if (typeof expected === 'number' && typeof actual === 'number') {
    if (!numbersClose(actual, expected, tol)) out.push(`${path}: ${actual} != ${expected}`)
  } else if (typeof expected === 'string' && typeof actual === 'string') {
    const en = expected.match(NUM) || []
    const an = actual.match(NUM) || []
    const et = expected.replace(NUM, '#')
    const at = actual.replace(NUM, '#')
    if (et !== at || en.length !== an.length) {
      out.push(`${path}: "${actual}" != "${expected}"`)
    } else {
      for (let i = 0; i < en.length; i++) {
        if (!numbersClose(Number(an[i]), Number(en[i]), tol)) {
          out.push(`${path}: number #${i} ${an[i]} != ${en[i]}  ("${actual}" vs "${expected}")`)
          break
        }
      }
    }
  } else if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || actual.length !== expected.length) {
      out.push(`${path}: array length ${Array.isArray(actual) ? actual.length : typeof actual} != ${expected.length}`)
    } else expected.forEach((e, i) => diff(actual[i], e, spec, `${path}[${i}]`, out))
  } else if (expected && typeof expected === 'object') {
    if (!actual || typeof actual !== 'object') out.push(`${path}: expected object, got ${actual}`)
    else {
      const a = actual as Record<string, unknown>
      const e = expected as Record<string, unknown>
      for (const k of new Set([...Object.keys(a), ...Object.keys(e)])) {
        if (!(k in e)) out.push(`${path}.${k}: unexpected key`)
        else if (!(k in a)) out.push(`${path}.${k}: missing key`)
        else diff(a[k], e[k], spec, `${path}.${k}`, out)
      }
    }
  } else if (actual !== expected) {
    out.push(`${path}: ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`)
  }
  return out
}

export function readGolden(file: string): unknown | undefined {
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined
}

export function writeGolden(file: string, data: unknown) {
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, JSON.stringify(data, null, 2) + '\n')
}
