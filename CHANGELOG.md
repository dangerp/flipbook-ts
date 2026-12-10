# Changelog

All notable changes to `@dangerp/flipbook-typescript`. Newest first. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [Semantic Versioning](https://semver.org/),
with one rule while the version is 0.x: a minor bump (0.2.0) may contain breaking changes, a patch bump (0.1.3) only
adds fixes and backwards-compatible features. Each release's section is also its GitHub release description.

Latest copy of this file: https://github.com/dangerp/flipbook-ts/releases/latest/download/CHANGELOG.md

## [0.1.2] - 2026-12-10

### Upgrade notes

- `motion` now defaults to `'auto'`: for visitors who ask their system for reduced motion, flips and zooms jump to
  their end state instead of animating. Pass `motion: 'full'` to always animate.
- The root element gained `role="region"`, `aria-roledescription="book"`, an `aria-label` (default `'Book'`; set
  `label`) and `position: relative`, and it now contains a second child after `.viewport`: a visually hidden
  `.announcer` live region. Code that selects the root's children by position, or styles `.flipbook > *`, may be
  affected.
- The repository moved from `dangerp/flipbook-vue` to `dangerp/flipbook-ts`. Old GitHub URLs redirect, but update the
  install URL: `https://github.com/dangerp/flipbook-ts/releases/download/v0.1.2/dangerp-flipbook-typescript-0.1.2.tgz`.

### Added

- `label` option: accessible name of the book. Page changes are announced politely ("Pages 4 and 5 of 24").
- `motion` option (`'auto'`, `'full'`, `'reduced'`) that follows the visitor's `prefers-reduced-motion` setting live.
- `keyboard` option (off by default): focusable book; arrow keys flip, `+` / `=` and `-` zoom; modified keys and form
  fields are ignored.
- The book follows changes of its container's size (`ResizeObserver`), not just window resizes. `resize()` still
  re-measures on demand.
- A `[flipbook]` console warning when the container has no width or height (one per episode; the book recovers when
  the container gets a size).
- `homepage` and `bugs` URLs in `package.json`; this changelog is shipped in the package.

### Changed

- Documentation: `startPage` equal to the current page is a no-op (safe to drive from a URL); `zoomIn()` and
  `zoomOut()` keep the centre fixed unless given a point, and a mouse event can be passed as that point;
  `pagesHiRes` entries are indexed like `pages` (see 0.1.1).

### Internal (no effect on consumers)

- The browser test suite was cut back to smoke tests; logic is covered by unit tests and mutation testing.
- Prettier is part of the toolchain (`yarn format`; `yarn check` warns about unformatted files).
- CI caches the Playwright browsers; a timing-dependent browser test was made reliable.

## [0.1.1] - 2026-12-10

First tagged release: a framework-free TypeScript port of [flipbook-vue](https://github.com/ts1/flipbook-vue).

### Added

- `new Flipbook(container, options)` with `state`, `setOptions`, `on`, `flipLeft/Right`, `zoomIn/Out`, `resize` and
  `destroy`; the original component's options and events, plus a `change` event.
- Bundled, self-contained type declarations (`dist/index.d.ts`), an ES module and a `<script>` global build
  (`dist/flipbook.iife.js`), no runtime dependencies.
- `pagesHiRes` accepts `null` placeholders and is indexed exactly like `pages` (a leading `null` cover needs a
  placeholder in `pagesHiRes` too).
- `llms.txt`, an agent skill (`skills/flipbook-integration`) and type-checked React, Vue 3, Svelte 5 and plain HTML
  examples (`examples/integrations`).
- Installed from the GitHub release tarball; not published to npm.
