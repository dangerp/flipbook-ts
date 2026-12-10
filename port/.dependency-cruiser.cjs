/**
 * Layering (dependencies only point downward):
 *   facade (L3) -> dom (L2) -> runtime (L1) -> core (L0)
 * core imports nothing but core (and rematrix); no cycles; no dev dependencies in shipped code.
 */
module.exports = {
  forbidden: [
    { name: 'no-circular', severity: 'error', from: {}, to: { circular: true } },
    {
      name: 'core-is-pure',
      comment: 'core/ may only import core/ (and assets / rematrix)',
      severity: 'error',
      from: { path: '^src/core/' },
      to: { path: '^src/(runtime|dom|facade)/' },
    },
    {
      name: 'runtime-below-dom',
      comment: 'runtime/ may only import core/ and runtime/',
      severity: 'error',
      from: { path: '^src/runtime/' },
      to: { path: '^src/(dom|facade)/' },
    },
    {
      name: 'dom-below-facade',
      comment: 'dom/ may import core/, runtime/ (interfaces) and dom/',
      severity: 'error',
      from: { path: '^src/dom/' },
      to: { path: '^src/facade/' },
    },
    {
      name: 'no-dev-deps-in-src',
      severity: 'error',
      from: { path: '^src/', pathNot: '\\.test\\.ts$' },
      to: { dependencyTypes: ['npm-dev'] },
    },
  ],
  options: {
    tsConfig: { fileName: 'tsconfig.json' },
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '\\.test\\.ts$' },
  },
}
