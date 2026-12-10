# Integration examples

Copy-paste starting points for using `@dangerp/flipbook-typescript` in common setups. Each one does the same things:

- creates the book once, on the client only (never during server rendering),
- keeps it in sync with changing props through `setOptions` (it never recreates the instance),
- calls `destroy()` on teardown,
- shows page and button state from the `change` event (which is not fired for the initial state, so read `book.state` once).

The book fills its container, so **the container needs a width and height**.

| Folder     | Setup                                                                                            |
| ---------- | ------------------------------------------------------------------------------------------------ |
| `vanilla/` | Plain HTML with a `<script>` tag (the `Flipbook` global from `dist/flipbook.iife.js`)            |
| `react/`   | React 19 function component (`FlipbookView`) and a `Reader` with buttons; safe under strict mode |
| `vue/`     | Vue 3 single-file component (`Flipbook.vue`, `<script setup lang="ts">`) and a `Reader.vue`      |
| `svelte/`  | Svelte 5 component (`Flipbook.svelte`, runes) and a `Reader.svelte`; safe with SvelteKit         |

Next.js, Nuxt and SvelteKit: use the React, Vue or Svelte component as is. Importing the library is safe on the server,
and the components only construct the book inside `useEffect` / `onMounted` / `onMount`. In Next.js add `'use client'` at the
top of the React file.

Remember that `pagesHiRes` is indexed exactly like `pages` (a leading `null` cover needs a `null` or `''` placeholder).

## Checking them

The components are type-checked against the built library, so they cannot drift from the API:

```sh
yarn build                      # in the repository root
cd examples/integrations
yarn install && yarn check      # tsc (React), vue-tsc (Vue), svelte-check (Svelte)
```

CI runs this too. The type-check does not run the components; `vanilla/index.html` can be opened straight from the
repository after `yarn build`.
