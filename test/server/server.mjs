// Dependency-free static server for the test harness.
//   /impl/<name>/...   -> test/driver/<name>/...   (harness pages for each implementation)
//   /dist/...          -> <repo>/dist/...          (legacy builds)
//   /vendor/vue3.js    -> vue 3 global build       (legacy harness only)
//   /vendor/vue2.js    -> vue 2 global build       (legacy harness only)
//   /fixtures/...      -> test/fixtures/...        (?delay=<ms> delays the response)
import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const testRoot = join(here, '..')
const repoRoot = join(testRoot, '..')
const port = Number(process.env.FLIPBOOK_TEST_PORT || 47311)

const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.css': 'text/css',
}

const roots = [
  ['/impl/', join(testRoot, 'driver')],
  // FLIPBOOK_DIST lets the mutation runner point at a build of a *scratch copy* of the sources
  ['/dist/', process.env.FLIPBOOK_DIST || join(repoRoot, 'dist')],
  ['/fixtures/', join(testRoot, 'fixtures')],
  // FLIPBOOK_EXTRA_ROOT: any extra directory (e.g. a candidate build + its own harness page), served at /extra/
  ...(process.env.FLIPBOOK_EXTRA_ROOT ? [['/extra/', process.env.FLIPBOOK_EXTRA_ROOT]] : []),
  ['/port-dist/', join(testRoot, '..', 'port', 'dist')],
]
const vendor = {
  '/vendor/vue3.js': join(testRoot, 'node_modules/vue/dist/vue.global.prod.js'),
  '/vendor/vue2.js': join(testRoot, 'node_modules/vue2/dist/vue.min.js'),
}

function resolve(pathname) {
  if (vendor[pathname]) return vendor[pathname]
  for (const [prefix, dir] of roots) {
    if (pathname.startsWith(prefix)) {
      const rel = normalize(pathname.slice(prefix.length))
      if (rel.startsWith('..')) return null
      return join(dir, rel)
    }
  }
  return null
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`)
    const file = resolve(decodeURIComponent(url.pathname))
    if (!file) {
      res.writeHead(404).end('not found')
      return
    }
    try {
      const body = await readFile(file)
      const delay = Number(url.searchParams.get('delay') || 0)
      if (delay) await new Promise((r) => setTimeout(r, delay))
      res.writeHead(200, {
        'content-type': types[extname(file)] || 'application/octet-stream',
        'cache-control': 'no-store',
      })
      res.end(body)
    } catch {
      res.writeHead(404).end('not found')
    }
  })
  .listen(port, '127.0.0.1', () => console.log(`test server on ${port}`))
