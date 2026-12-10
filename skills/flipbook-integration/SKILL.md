---
name: flipbook-integration
description: Add a 3D page-flip book (flipbook) to a web project with @dangerp/flipbook-typescript. Use when the user wants a flipbook, page-turn viewer, magazine/catalog/brochure viewer, or image-page book in any framework (React, Vue, Svelte, plain HTML).
---

# Integrating @dangerp/flipbook-typescript

Read `llms.txt` in the package (`node_modules/@dangerp/flipbook-typescript/llms.txt`) for the full API; types are in `dist/index.d.ts` (every option has JSDoc with its default).

## Steps

1. **Install** (not on npm; use the release tarball URL, pinned to a version): `yarn add @dangerp/flipbook-typescript@<tarball URL>` (or `npm i` / `pnpm add` with the same URL). Ask the user for the URL if you do not know the repository.
2. **Prepare a sized container.** The book fills its container, so give it an explicit width and height (e.g. `width: 90vw; height: 90vh`). A zero-height container renders nothing; this is the most common mistake.
3. **Prepare page images**: same aspect ratio, one URL per page, optional `pagesHiRes` for zoom (same indexes as `pages`). A leading `null` shows the first real page alone as a cover.
4. **Create it on the client only**, after the element exists, and destroy it on teardown.
5. **Wire UI** (buttons, page counter) through `book.on('change', state => ...)` and the methods; never reach into the library's DOM.
6. **Verify** in a browser: pages show, a drag flips a page, no `[flipbook]` console warnings. Type-check with `tsc --noEmit`.

## Patterns

Full, type-checked components for React, Vue 3, Svelte 5 and plain HTML are in the repository under `examples/integrations/` (https://github.com/dangerp/flipbook-ts/tree/main/examples/integrations); prefer copying those. The short versions:

Plain TypeScript:

```ts
const book = new Flipbook(el, { pages });
const off = book.on("change", render);
// teardown
off();
book.destroy();
```

React:

```tsx
function Book({ pages }: { pages: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const book = useRef<Flipbook>();
  useEffect(() => {
    book.current = new Flipbook(ref.current!, { pages });
    return () => book.current?.destroy();
  }, []); // create once
  useEffect(() => book.current?.setOptions({ pages }), [pages]); // then update
  return <div ref={ref} style={{ width: "90vw", height: "90vh" }} />;
}
```

Vue 3: `onMounted(() => { book = new Flipbook(el.value!, opts) })`, `watch(() => props.pages, p => book.setOptions({ pages: p }))`, `onBeforeUnmount(() => book.destroy())`.

Svelte: `onMount(() => { const b = new Flipbook(el, opts); return () => b.destroy() })`.

Next/Nuxt/SvelteKit: import is SSR-safe, but construct only inside client-only lifecycle hooks (`useEffect`, `onMounted`, `onMount`).

## Accessibility

Always pass a meaningful `label` (for example the document title). Consider `keyboard: true` for readers that have no other controls. Animations already respect `prefers-reduced-motion` (`motion: 'auto'`).

## Upgrading

Before changing the pinned version, read `CHANGELOG.md` (in the package, or at https://github.com/dangerp/flipbook-ts/releases/latest/download/CHANGELOG.md): the sections between the installed and the target version, "Upgrade notes" first.

## Pitfalls

- `pagesHiRes` must line up index-for-index with `pages`. If `pages` starts with `null` (cover), `pagesHiRes` needs a `null` or `''` in slot 0 too; dropping it makes zoomed pages show their neighbour's image. Entries that are `null`, `''` or missing fall back to the normal image.
- Recreating the instance on every render/prop change: use `setOptions`.
- Forgetting `destroy()` (leaks a window resize listener and animations).
- `zooms: []` is invalid; use `null` to disable zoom.
- A `[flipbook] the container is 0x…` console warning means the container has no width or height. (Container size changes are followed automatically; `book.resize()` is only for an immediate re-measure.)
- Right-to-left documents: `forwardDirection: 'left'` (and order `pages` in reading order).
