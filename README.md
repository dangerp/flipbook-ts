# @dangerp/flipbook-typescript

A framework-free 3D page-flip book (flip animation, zoom, drag/swipe, lighting) written in TypeScript.
A port of [flipbook-vue](https://github.com/ts1/flipbook-vue) by Takeshi Sone (MIT): same options, same events,
same DOM and CSS classes, and the same behavior (see [Behavior parity](#behavior-parity)), without Vue.

Not published to npm: it is installed from a GitHub release tarball.

## Install

Releases are tagged `vX.Y.Z` and carry `dangerp-flipbook-typescript-X.Y.Z.tgz`. With Yarn (Berry) or any npm client:

```sh
yarn add @dangerp/flipbook-typescript@https://github.com/dangerp/flipbook-vue/releases/download/v0.1.0/dangerp-flipbook-typescript-0.1.0.tgz
```

The URL ends up in `package.json` and Yarn pins a checksum in `yarn.lock`, so a remote build only downloads and
unpacks it (`yarn install --immutable`); the library is never built on your server. To upgrade, run the same
command with the new version. A plain `<script>` global (`Flipbook`) is in the tarball too:
`node_modules/@dangerp/flipbook-typescript/dist/flipbook.iife.js`.

## Usage

```ts
import { Flipbook } from '@dangerp/flipbook-typescript'

const book = new Flipbook(containerEl, { pages: ['1.jpg', '2.jpg', '3.jpg', '4.jpg'] })
book.on('flip-right-end', (page) => {})
book.on('change', (state) => {})   // page, numPages, canFlipLeft/Right, canZoomIn/Out
book.setOptions({ startPage: 3 })
book.flipRight(); book.zoomIn(); book.resize(); book.destroy()
```

The **container's size is the book's size**; give it a width and height. If it is wider than tall (and `singlePage`
is false) two pages are shown, otherwise one. The instance follows window resizes and container size changes
(`ResizeObserver`); `resize()` re-measures on demand. A container with no width or height logs a `[flipbook]` warning.

## For AI agents

The package ships `llms.txt` (the whole API on one page, with gotchas) and `skills/flipbook-integration/SKILL.md`
(an agent skill: step-by-step integration plus React, Vue and Svelte patterns), both under
`node_modules/@dangerp/flipbook-typescript/`. Copy the skill folder into your project's skills directory
(for example `.claude/skills/`) to have it picked up automatically. Types are self-contained
(`dist/index.d.ts`, every option documented with its default).

Copy-paste examples for plain HTML, React, Vue 3 and Svelte 5 (also usable from Next.js, Nuxt and SvelteKit) are in
[`examples/integrations`](examples/integrations) and are type-checked in CI.

## Options

Pass them to the constructor, or change them later with `setOptions` (`undefined` restores the default).

| Option | Default | |
| --- | --- | --- |
| `pages` | (required) | Array of image URLs, all with the same aspect ratio. A leading `null` shows the next page alone as the cover. |
| `pagesHiRes` | `[]` | High-resolution versions of `pages`, used when zoomed. Indexed exactly like `pages`: if `pages` starts with a `null` cover, start `pagesHiRes` with `null` (or `''`) as well, otherwise every hi-res image is one page off. A `null`, empty or missing entry uses the normal image. |
| `flipDuration` | `1000` | Page flip animation, ms. |
| `zoomDuration` | `500` | Zoom animation, ms. |
| `zooms` | `[1, 2, 4]` | Possible magnifications. `null` means no zoom. Do not pass an empty array. |
| `ambient` | `0.4` | Ambient light 0 to 1; smaller gives more shade. |
| `gloss` | `0.6` | Specular light 0 to 1; higher is glossier. |
| `perspective` | `2400` | Distance in pixels between screen and viewer; higher gives less effect. |
| `nPolygons` | `10` | Slices per page; higher is smoother but slower. |
| `singlePage` | `false` | Force single page mode (applied on the next resize). |
| `forwardDirection` | `'right'` | Reading direction; `'left'` for right-to-left documents. |
| `centering` | `true` | Center cover pages. |
| `startPage` | `null` | Page number (1 or more) to open; changing it navigates. |
| `loadingImage` | built-in SVG | Image shown while a page loads. |
| `clickToZoom` | `true` | Zoom on click or tap. |
| `dragToFlip` | `true` | Flip by dragging or swiping. |
| `swipeMin` | `3` | Pixels of movement before a drag starts a flip (and below which a click is a click). |
| `wheel` | `'scroll'` | `'zoom'`: the wheel zooms; otherwise it scrolls the zoomed page. |
| `motion` | `'auto'` | `'auto'` follows the visitor's `prefers-reduced-motion` (flips and zooms jump to their end state), `'full'` always animates, `'reduced'` never does. |
| `label` | `'Book'` | Accessible name of the book (`role="region"`, `aria-label`). Page changes are announced politely ("Pages 4 and 5 of 24"). |
| `keyboard` | `false` | `true` makes the book focusable and handles the arrow keys (flip) and `+` / `-` (zoom); modified keys and form fields are ignored. |

Invalid options log a `[flipbook]` warning and are otherwise used as given.

## Events and methods

`book.on(name, listener)` returns an unsubscribe function.

| Event | Argument |
| --- | --- |
| `flip-left-start` / `flip-right-start` | page number before the flip |
| `flip-left-end` / `flip-right-end` | page number after the flip |
| `zoom-start` / `zoom-end` | magnification after the zoom |
| `change` | the new state (below); not fired for the initial state |

`book.state` is `{ page, numPages, canFlipLeft, canFlipRight, canZoomIn, canZoomOut }`
(`canFlip*` is false while a flip is animating). Methods: `flipLeft()`, `flipRight()`, `zoomIn(at?)`,
`zoomOut(at?)` (`at` is `{ pageX, pageY }`, or a mouse event, to keep fixed; without it the centre stays fixed), `setOptions()`, `resize()`, `destroy()`.

## Accessibility

The root is a labelled `region` (set `label`), a visually hidden live region announces the visible pages after each flip,
and `motion: 'auto'` respects reduced-motion preferences. Keyboard control is opt-in (`keyboard: true`). Per-page
alternative text is not supported yet.

## CSS

The library injects its own stylesheet (scoped under `.flipbook`) and the root element fills the container.
Classes you may want to style: `.viewport` (everything), `.bounding-box` (approximate bounds of the displayed
pages, handy for `box-shadow`), `.page`, `.polygon`, `.lighting`, `.click-to-flip`.

## Behavior parity

The original component's behavior is pinned by a browser test suite (`test/`): hundreds of exact numeric
snapshots of every polygon matrix and lighting gradient, pixel baselines, and behavior specs, recorded from
the original Vue implementation and run on Chromium, Firefox and WebKit. Quirks of the original are
reproduced on purpose (tests named `characterization: ...`). Differences: no Vue, the root fills its container,
`destroy()` also removes the window resize listener, `setOptions`/`change`, and the ES2020 build (no IE 11).

## Development

```sh
yarn install
yarn check        # typecheck, layering rules, unit tests, build, type-check of the built .d.ts, package lint (publint, are-the-types-wrong)
yarn mutation     # StrykerJS on core/behavior/runtime with the unit tests (fails below 85%)
yarn demo         # builds, then serves a hand-test page at http://127.0.0.1:47320/ (DEMO_PORT to change)
bin/test          # the browser suite (Chromium, Firefox, WebKit); see test/README.md
```

`src/` is layered, dependencies point down only (enforced by `yarn deps`):

| Dir | Contents |
| --- | --- |
| `src/core` | pure code: options, page model, layout, geometry (polygons), lighting, zoom math, easing, matrix, emitter, environment interfaces |
| `src/runtime` | `Store`/`Runtime` interfaces and the microtask scheduler (swappable; the contract tests in `scheduler.test.ts` define what an implementation must do) |
| `src/behavior` | flip, zoom, input, page navigation, watchers; talks to the outside only through `core/env` |
| `src/dom` | renderer, image loader, styles |
| `src/facade` | the `Flipbook` class |

`src/test-support` has helpers for unit tests (a fake clock, animation frames and viewport).

### Making a release

1. Bump `version` in `package.json` and commit.
2. `git tag v<version> && git push origin v<version>`: the `release` workflow runs the checks, packs, and attaches
   the tarball. Or locally: `yarn pack`, then upload the `.tgz` to a GitHub release.

## Credits and license

MIT. Copyright (c) Takeshi Sone and flipbook-vue contributors (the original component, whose credits include
vivekKodira, siderisng and MaikoTan), and (c) 2026 dangerp.
