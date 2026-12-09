# legacy-vue driver (temporary)

Harness pages that run the **original Vue component** (built into `../../dist` by the
repo's own `pnpm dist`) and expose it through the implementation-neutral contract in
`../contract.d.ts` (`window.__harness`).

This is the *oracle* for the characterization suite. Vue is used here and nowhere else in
`test/`. Delete this directory (and the `vue`/`vue2` devDependencies) once the port is
accepted.

- `vue3.html` – Vue 3 build (`dist/flipbook.js`)
- `vue2.html` – Vue 2 build (`dist/vue2/flipbook.js`)
