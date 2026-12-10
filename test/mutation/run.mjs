// Mutation check for the test suite. For each mutant: copy src/ to a SCRATCH dir (never touches
// the repo's sources), apply one deliberate bug, build, run the Chromium suite, and report
// whether the suite noticed ("killed") or not ("SURVIVED").
//
//   MUT_DIR=<scratch dir> node test/mutation/run.mjs [id ...]
import { execFileSync, spawnSync } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const testRoot = join(here, '..')
const repo = join(testRoot, '..')
const scratch = process.env.MUT_DIR
if (!scratch) throw new Error('set MUT_DIR to a scratch directory outside the repo')
const only = process.argv.slice(2)
const mutants = JSON.parse(readFileSync(join(here, 'mutants.json'), 'utf8')).filter((m) => !only.length || only.includes(m.id))
const results = []

mkdirSync(scratch, { recursive: true })
if (!existsSync(join(scratch, 'node_modules'))) symlinkSync(join(repo, 'node_modules'), join(scratch, 'node_modules'))

for (const m of mutants) {
  rmSync(join(scratch, 'src'), { recursive: true, force: true })
  rmSync(join(scratch, 'dist'), { recursive: true, force: true })
  cpSync(join(repo, 'src'), join(scratch, 'src'), { recursive: true })
  for (const f of ['rollup.config.js', 'package.json']) cpSync(join(repo, f), join(scratch, f))

  const file = join(scratch, 'src', m.file)
  const src = readFileSync(file, 'utf8')
  const count = src.split(m.find).length - 1
  if (count !== 1) {
    results.push({ id: m.id, status: `BAD MUTANT (pattern found ${count}x)` })
    console.log(`${m.id}: BAD MUTANT (pattern found ${count}x)`)
    continue
  }
  writeFileSync(file, src.replace(m.find, () => m.replace))

  const build = spawnSync('node_modules/.bin/rollup', ['-c', 'rollup.config.js'], { cwd: scratch, encoding: 'utf8' })
  if (build.status !== 0) {
    results.push({ id: m.id, status: 'BUILD FAILED' })
    console.log(`${m.id}: BUILD FAILED\n${build.stderr.slice(-500)}`)
    continue
  }

  const t = spawnSync('npx', ['playwright', 'test', '--project=chromium', '--max-failures=1', '--reporter=line'], {
    cwd: testRoot,
    encoding: 'utf8',
    env: { ...process.env, FLIPBOOK_DIST: join(scratch, 'dist'), PLAYWRIGHT_BROWSERS_PATH: join(testRoot, '.browsers'), FLIPBOOK_TEST_PORT: '47312' },
    timeout: 20 * 60_000,
  })
  const out = (t.stdout || '') + (t.stderr || '')
  const killedBy = (out.match(/\d+\) \[chromium\] › (specs\/[^\s]+)/) || [])[1]
  const status = t.status === 0 ? 'SURVIVED' : 'killed'
  results.push({ id: m.id, status, killedBy })
  console.log(`${m.id}: ${status}${killedBy ? '  by ' + killedBy : ''}`)
}

writeFileSync(join(scratch, 'results.json'), JSON.stringify(results, null, 2))
const survived = results.filter((r) => r.status !== 'killed')
console.log(`\n${results.length - survived.length}/${results.length} killed`)
if (survived.length) console.log('Not killed:', survived.map((r) => `${r.id} (${r.status})`).join(', '))
