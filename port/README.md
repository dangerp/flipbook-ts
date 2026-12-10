# flipbook port (work in progress)

Framework-free TypeScript port of flipbook-vue. Name and publishing are undecided.

```ts
import { Flipbook } from './src'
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

`pnpm check` (typecheck + layering + unit tests), `pnpm build`, and from the repo root `IMPL=port bin/test`
for the integration suite (it builds the port first). See `tmp/docs/port-strategy.md` (local, git-ignored).

## Status

Phases 1-6 done: the full characterization suite (Chromium, Firefox, WebKit) passes against the port.
Not done yet: packaging polish and docs (phase 7), removing the Vue oracle, new tests (destroy leaks, two
instances, SSR import), and the known legacy quirks are all still reproduced on purpose.
