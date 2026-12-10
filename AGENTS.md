# AGENTS.md

Guidance for AI agents working in this repo. User-facing docs (options, events, install) are in `README.md`.

## What this is

`@dangerp/flipbook-typescript`: a framework-free 3D page-flip book in TypeScript, a port of `flipbook-vue` by ts1
(the original Vue + CoffeeScript source was removed in the "Replace the Vue/CoffeeScript implementation" commit;
find it in the parent of that commit). Distributed as a GitHub release tarball, not on npm.

It started as a behavior-identical port, verified with a large browser suite recorded from the original Vue
component. That suite has been cut back to smoke tests: the logic is covered by unit tests next to the code (and by
mutation testing), and `src/core/geometry.golden.test.ts` still checks the flip polygons against ones recorded from
the original (`src/core/geometry-golden/`, frozen).

## Layout

| Path                     | Purpose                                                                                                                                  |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `src/core`               | Pure code (no DOM, no state): options, page model, layout, geometry, lighting, zoom math, easing, matrix, emitter, `env.ts` interfaces   |
| `src/runtime`            | `Store`/`Runtime` interfaces and the microtask scheduler. Swappable; `scheduler.test.ts` holds the contract any implementation must pass |
| `src/behavior`           | Flip, zoom, input, page navigation, watchers. Only talks to the outside via `core/env` interfaces                                        |
| `src/dom`                | Renderer, image loader, styles                                                                                                           |
| `src/facade`             | The `Flipbook` class that wires everything                                                                                               |
| `src/test-support`       | Unit-test helpers (fake clock/frames/viewport); not shipped                                                                              |
| `test/`                  | Playwright browser suite (own package, own lockfile); see `test/README.md`                                                               |
| `examples/demo`          | Hand-test page (`yarn demo`)                                                                                                             |
| `examples/integrations`  | Type-checked React / Vue / Svelte components and a plain HTML page (own Yarn project; `yarn check` there, after `yarn build`)            |
| `type-tests/consumer.ts` | Type-checks the built `.d.ts` the way an application uses it                                                                             |

Dependencies point down only (`facade` > `dom`, `behavior` > `runtime` > `core`); `yarn deps` enforces it.

## Commands

Package manager is **Yarn Berry** (pinned in `packageManager`; run `corepack enable` once; Node 22, nvm if `node` is not on PATH). `yarn.lock` is committed; CI uses `yarn install --immutable`. The `test/` directory is a separate Yarn project with its own lockfile.

```sh
yarn install
yarn check        # tsc, layering (dependency-cruiser), vitest unit tests, build, type-check of dist/*.d.ts
yarn test         # unit tests only
yarn format       # Prettier, whole repo (settings in .prettierrc.json)
yarn mutation     # StrykerJS, unit tests only; fails below 85% (currently ~89%)
yarn demo         # build + serve the hand-test page on http://127.0.0.1:47320/
bin/test          # build + browser smoke tests (Chromium, Firefox, WebKit, ~20 s). Args go to playwright
```

CI (`.github/workflows/ci.yml`) runs `yarn check` and `bin/test`. Pushing a tag `vX.Y.Z` (matching
`package.json`) makes `release.yml` attach the package tarball to a GitHub release. Don't bump versions or tag
unless asked.

## Things to know before editing

- Public API changes also need the examples in `examples/integrations` updated (CI type-checks them).
- **Parity with the original is not a goal.** Fixes, features and behavior changes are welcome. Quirks inherited from
  the original may be fixed; if a unit test pins one, change the test in the same commit and say why. Changing the
  flip geometry means re-recording `src/core/geometry-golden/` (or retiring that test), so do it deliberately.
- **Testing pyramid.** Put logic tests in unit tests next to the code (fast, mutation-tested). Browser tests
  (`test/specs`) are for what only a real browser can show: layout, CSS 3D, pointer events, observers, media queries.
  Keep them few.
- **Pure core, effects at the edges.** Computed values are functions of a state snapshot (`Model`); writes go
  through `rt.store.set`, effects (DOM, timers, images) through `Env`/renderer. Watchers (legacy `watch:` block)
  live in `behavior/watchers.ts`, declared as data in the original order. Never write state from a derived function
  (that is the bug that made the original hang under Vue 3.5).
- **Timing matters.** Writes are visible immediately; watchers and render run once, in a microtask flush, watchers
  first. Several pinned quirks depend on that (see the stale `centerOffset` read in `goToPage`).
- **Public API surface** is `src/index.ts`, `core/types.ts` (options, events, state), the README tables and the
  CSS class names / DOM structure the test snapshot reads. Keep them in sync.
- `llms.txt` and `skills/flipbook-integration/SKILL.md` ship in the package for consuming agents: update them with any public API change. `dist/*.d.ts` are bundled by `dts-bundle-generator` (plain `tsc` output has extensionless imports that Node16 ESM consumers cannot resolve); `yarn check` verifies the package with publint and attw.
- `rematrix` is bundled into `dist` (a devDependency on purpose), so the package has no runtime dependencies.
- Build targets ES2020 (no IE 11); the Trident user-agent code paths from the original are kept and tested.
- No unit-test-only escape hatches in shipped code; unit tests live next to the code as `*.test.ts`.

## Conventions

- 2-space indent, no semicolons, single quotes, strict TypeScript. Small focused modules (soft cap ~200 lines).
- Commit messages: short, imperative, sentence case. Branches created by agents start with `agent_`.
- Add or update unit tests with every change; run `yarn check` and `bin/test` before committing behavior changes.
- **Run `yarn format` before committing.** `yarn check` ends with a non-failing warning listing files that need
  Prettier; do not leave any. Keep pure reformatting (whole files or the repo) in its own commit, separate from
  logic or tooling changes, so reviews and `git blame` stay readable.
