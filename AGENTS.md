# AGENTS.md

Guidance for AI agents working in this repo. For user-facing docs (props, events, slot props) see `README.md`.

## What this is

`flipbook-vue` is an npm package: a single Vue component that renders images as a 3D page-flip book (flip animation, zoom, drag/swipe, lighting). It supports **Vue 3 (default) and Vue 2.6.10+** and IE 11. Current version: see `package.json` (1.0.0-beta.x). Upstream author: ts1 (`github:ts1/flipbook-vue`).

## Layout

| Path | Purpose |
| --- | --- |
| `src/Flipbook.vue` | The entire component (~960 lines): template, **CoffeeScript** script (`<script lang="coffee">`), scoped CSS |
| `src/matrix.coffee` | Small `Matrix` wrapper over `rematrix` (the only runtime dependency) used for 3D transforms |
| `src/wrapper.coffee` | Entry for browser/IIFE builds: registers `flipbook` globally on Vue 2, or sets `window.Flipbook` on Vue 3 |
| `src/spinner.svg` | Default loading image (inlined via `@rollup/plugin-url`) |
| `types/flipbook.d.ts` | Hand-written TypeScript declarations. **Must be updated by hand** when props, methods or slot scope change |
| `rollup.config.js` | Builds 6 bundles: ESM + CJS + IIFE (plain and minified) for both Vue 3 (`dist/`) and Vue 2 (`dist/vue2/`) |
| `examples/demo` | Vue CLI (Vue 3) demo app, deployed to GitHub Pages. The best place to try changes (`App.vue` is the demo source) |
| `examples/vue{2,3}{module,browser}` | Minimal usage examples. The `*browser` ones commit a built `flipbook.min.js` |
| `.github/workflows` | `demo.yml` (deploy demo on push to `master`), `release.yml` (publish to npm on `v*` tag) |

## Commands

Package manager is **pnpm** (CI uses pnpm 7, Node 16).

```sh
pnpm i                      # install root dev deps
pnpm dist                   # rollup build -> dist/ (gitignored)
cd examples/demo && pnpm i && pnpm serve   # demo dev server (links the package via link:../..)
```

There is **no test suite, linter, or `bin/` scripts** in this repo. Verify changes by running `pnpm dist` (must succeed for both Vue 3 and Vue 2 targets) and exercising the demo manually. If asked to add tests, ask the user first.

## Things to know before editing

- **The source language is CoffeeScript 2**, not JS/TS. Indentation-significant; mind implicit returns and `->` vs `=>` (bound `this`). Do not convert files to JS unless asked.
- **One source, two Vue targets.** The same `Flipbook.vue` is compiled with `rollup-plugin-vue` (Vue 3) and `rollup-plugin-vue2` (Vue 2). Keep code compatible with both: no Vue-3-only APIs, and the template must stay valid in both. Note the component uses the Vue 2 hook name `beforeDestroy`.
- The build is transpiled with **buble** for IE 11, so avoid syntax/features buble can't handle in the emitted JS, and be cautious about browser APIs that IE lacks (the component already has `IE`/pointer/touch/mouse event branches, see `onPointerDown`, `onTouchStart`, `onMouseDown`).
- Rendering model: a page is split into `nPolygons` vertical slices, each with its own CSS 3D matrix and lighting gradient (`makePolygonArray`, `computeLighting`). Flip animation lives in `flipStart` / `flipAuto` / `flipRevert` and uses `flip.progress` (0..1) with ease helpers at the top of the script.
- Page model: `pages` is an array of URLs; a leading `null` means a lone cover page. `currentPage`/`firstPage`/`secondPage` are 0-based internally, while the public `page` slot prop is 1-based. In 2-page mode `currentPage` is kept even (`&= ~1`). `fixFirstPage` handles the `null` cover in single-page mode.
- Zoom: `zooms` array and `zoomIndex`; `pagesHiRes` images are swapped in when `zoom > 1`. Scrolling while zoomed uses `scrollLeft`/`scrollTop` plus `*Limited` computed values.
- Public API surface is documented in three places that must stay in sync: the `props` block in `Flipbook.vue`, `README.md`, and `types/flipbook.d.ts`. (Existing drift: `swipeMin` is in the types but not the README; the README's link to `src/App.vue` actually lives at `examples/demo/src/App.vue`.)
- `dist/` is gitignored and built in CI. Don't commit it. Don't hand-edit the committed `examples/vue*browser/flipbook.min.js` files; regenerate them from a build only if the user asks.
- Version bumps are their own commits (e.g. `1.0.0-beta.4`) and releases are triggered by pushing a `v*` tag. Don't bump versions or tag unless asked.

## Conventions

- Follow the existing style: 2-space indent, no semicolons, single quotes, small focused methods.
- Keep changes minimal and backwards compatible; this is a published library.
- Don't edit anything in `node_modules/` or vendored deps; use their public API or wrap them.
- Commit messages are short, imperative, and sentence case (e.g. `Fix scroll when dragToFlip is false`, `Update README`).
