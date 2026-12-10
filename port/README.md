# @dangerp/flipbook-typescript

Framework-free TypeScript port of [flipbook-vue](https://github.com/ts1/flipbook-vue) (MIT, by ts1).
Not published to npm: it is installed from a GitHub release tarball.

## Install

Releases are tagged `port-vX.Y.Z` and carry `dangerp-flipbook-typescript-X.Y.Z.tgz`. With Yarn (Berry) or any npm client:

```sh
yarn add @dangerp/flipbook-typescript@https://github.com/dangerp/flipbook-vue/releases/download/port-v0.1.0/dangerp-flipbook-typescript-0.1.0.tgz
```

The URL ends up in `package.json`, and Yarn pins a checksum in `yarn.lock`, so a remote build only downloads
and unpacks it (`yarn install --immutable`); the library is never built on your server. To upgrade, run the
same command with the new version. A plain `<script src=".../flipbook.iife.js">` global (`Flipbook`) is in the
tarball too (`node_modules/@dangerp/flipbook-typescript/dist/flipbook.iife.js`).

### Making a release

1. Bump `version` in `port/package.json` and commit.
2. `git tag port-v<version> && git push origin port-v<version>` (the `port release` workflow runs the checks,
   packs, and attaches the tarball), or locally `cd port && pnpm pack` and upload the `.tgz` to a release.

## Usage

```ts
import { Flipbook } from '@dangerp/flipbook-typescript'
const fb = new Flipbook(containerEl, { pages: ['1.jpg', '2.jpg', ...] })
fb.on('flip-right-end', (page) => {})
fb.on('change', (state) => {})        // page, numPages, canFlipLeft/Right, canZoomIn/Out
fb.setOptions({ startPage: 3 })
fb.flipRight(); fb.zoomIn(); fb.resize(); fb.destroy()
```

Options, defaults and events match the legacy component. The container's size is the book's size.

## Layout (dependencies point down only; enforced by `pnpm deps`)

| Dir | Layer | Contents |
| --- | --- | --- |
| `src/core` | L0 pure | options, page model, layout, geometry (polygons), lighting, zoom math, easing, matrix, emitter, env interfaces |
| `src/runtime` | L1 | `Store`/`Runtime` interfaces and the microtask scheduler (swappable; `runtimeContract` in `scheduler.test.ts` defines what an implementation must do) |
| `src/behavior` | L1.5 | flip, zoom, input, page navigation, watchers; talks to the outside only through `core/env` |
| `src/dom` | L2 | renderer, image loader, styles |
| `src/facade` | L3 | `Flipbook` |

`src/test-support` holds helpers for unit tests (a fake clock/frame/viewport environment).

## Try it by hand

```sh
cd port && pnpm demo      # builds, then serves http://127.0.0.1:47320/ (DEMO_PORT=... to change)
```

The demo page (`examples/demo/`) has buttons for the public methods, live controls for every option, a
container-size slider, and an event/`change` log. `window.fb` is the instance for console experiments.

## Commands

| Command | What |
| --- | --- |
| `pnpm check` | typecheck, layering rules, unit tests, build, and a type-check of the built `.d.ts` against a sample consumer |
| `pnpm mutation` | StrykerJS on `core`, `behavior`, `runtime` with the unit tests only (fails below 85%; currently ~89%) |
| `pnpm demo` | hand-test page, see above |
| `IMPL=port bin/test` (repo root) | the integration suite (Chromium, Firefox, WebKit); builds the port first |

## Status

Done: the full characterization suite passes against the port (all three engines); unit tests for every core
module, the behavior layer (fake clock/frames/viewport) and the runtime contract; golden-backed geometry unit
tests; port-only lifecycle specs (destroy leaves nothing behind, two instances, partial `setOptions`, `change`,
option warnings); SSR-safe import; public type tests; mutation testing.

Not done (needs your decision): remove the Vue oracle and the legacy `src/`; pick the package name and publish;
prune the integration suite now that unit tests exist (do it with `pnpm mutation` plus an integration-suite
mutation run as the guard); decide which legacy quirks to fix (they are reproduced on purpose today).
