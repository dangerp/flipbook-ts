/**
 * Layering (dependencies only point downward):
 *   facade (L3) -> dom (L2) -> runtime (L1) -> core (L0)
 * core imports nothing but core (and rematrix); no cycles; no dev dependencies in shipped code.
 */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "core-is-pure",
      comment: "core/ (L0) may only import core/ (and assets / rematrix)",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: "^src/(runtime|behavior|dom|facade)/" },
    },
    {
      name: "runtime-below-behavior",
      comment: "runtime/ (L1) may only import core/ and runtime/",
      severity: "error",
      from: { path: "^src/runtime/" },
      to: { path: "^src/(behavior|dom|facade)/" },
    },
    {
      name: "behavior-has-no-dom",
      comment:
        "behavior/ (L1.5) talks to the outside through core/env interfaces only",
      severity: "error",
      from: { path: "^src/behavior/" },
      to: { path: "^src/(dom|facade)/" },
    },
    {
      name: "dom-below-facade",
      comment:
        "dom/ (L2) may import core/ and runtime/ interfaces, not behavior/ or facade/",
      severity: "error",
      from: { path: "^src/dom/" },
      to: { path: "^src/(behavior|facade)/" },
    },
    {
      name: "no-dev-deps-in-src",
      severity: "error",
      from: { path: "^src/", pathNot: "\\.test\\.ts$" },
      // rematrix is a devDependency on purpose: it is bundled into dist (consumers install nothing)
      to: { dependencyTypes: ["npm-dev"], pathNot: "node_modules/rematrix" },
    },
  ],
  options: {
    tsConfig: { fileName: "tsconfig.json" },
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\.test\\.ts$" },
  },
};
