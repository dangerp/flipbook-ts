# AGENTS.md

Guidance for AI agents working in this repo. User-facing docs (options, events, install) are in `README.md`.

## What this is

`@dangerp/flipbook-typescript`: a framework-free 3D page-flip book in TypeScript, a port of `flipbook-vue` by ts1
(the original Vue + CoffeeScript source was removed in the "Replace the Vue/CoffeeScript implementation" commit;
find it in the parent of that commit). Distributed as a GitHub release tarball, not on npm.

The goal of the port is **identical behavior**. The browser suite in `test/` is the definition of identical:
its numeric goldens and pixel baselines were recorded from the original Vue component and are frozen.

## Layout

| Path | Purpose |
| --- | --- |
| `src/core` | Pure code (no DOM, no state): options, page model, layout, geometry, lighting, zoom math, easing, matrix, emitter, `env.ts` interfaces |
| `src/runtime` | `Store`/`Runtime` interfaces and the microtask scheduler. Swappable; `scheduler.test.ts` holds the contract any implementation must pass |
| `src/behavior` | Flip, zoom, input, page navigation, watchers. Only talks to the outside via `core/env` interfaces |
| `src/dom` | Renderer, image loader, styles |
| `src/facade` | The `Flipbook` class that wires everything |
| `src/test-support` | Unit-test helpers (fake clock/frames/viewport); not shipped |
| `test/` | Playwright browser suite (own package, own lockfile); see `test/README.md` |
| `examples/demo` | Hand-test page (`yarn demo`) |
| `examples/integrations` | Type-checked React / Vue / Svelte components and a plain HTML page (own Yarn project; `yarn check` there, after `yarn build`) |
| `type-tests/consumer.ts` | Type-checks the built `.d.ts` the way an application uses it |

Dependencies point down only (`facade` > `dom`, `behavior` > `runtime` > `core`); `yarn deps` enforces it.

## Commands

Package manager is **Yarn Berry** (pinned in `packageManager`; run `corepack enable` once; Node 22, nvm if `node` is not on PATH). `yarn.lock` is committed; CI uses `yarn install --immutable`. The `test/` directory is a separate Yarn project with its own lockfile.

```sh
yarn install
yarn check        # tsc, layering (dependency-cruiser), vitest unit tests, build, type-check of dist/*.d.ts
yarn test         # unit tests only
yarn mutation     # StrykerJS, unit tests only; fails below 85% (currently ~89%)
yarn demo         # build + serve the hand-test page on http://127.0.0.1:47320/
bin/test          # build + the browser suite (Chromium, Firefox, WebKit, ~1.5 min). Args go to playwright
```

CI (`.github/workflows/ci.yml`) runs `yarn check` and `bin/test`. Pushing a tag `vX.Y.Z` (matching
`package.json`) makes `release.yml` attach the package tarball to a GitHub release. Don't bump versions or tag
unless asked.

## Things to know before editing

- Public API changes also need the examples in `examples/integrations` updated (CI type-checks them).
- **Parity is no longer the goal.** The port is complete; fixes, features and behavior changes are welcome. Keep changes deliberate: the golden-backed suite still pins the original's behavior, so an intended change means updating the affected tests (and goldens, with `UPDATE_GOLDEN=1`) in the same commit and saying why. The next bullet describes the original rule, which applies to anything you do not intend to change.
- **Parity first (for what is not being changed).** Do not change behavior casually. Many odd behaviors are intentional copies of the original;
  tests named `characterization: ...` pin them. Changing one means editing the test in the same commit and saying why.
  Goldens are re-recorded (`UPDATE_GOLDEN=1`) only for an intended, agreed change.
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
