// Warns (never fails) when files need reformatting with Prettier; fix with `yarn format`.
// In GitHub Actions each file also becomes a workflow warning annotation.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const prettier = require.resolve("prettier/bin/prettier.cjs");
const result = spawnSync(
  process.execPath,
  [prettier, "--list-different", "."],
  { encoding: "utf8" },
);

const files = result.stdout.split("\n").filter(Boolean);
if (result.status !== 0 && result.status !== 1) {
  // Prettier itself reported errors (for example a syntax error in a file); say so, but still do not fail here
  console.warn(
    `\nWARNING: Prettier could not process some files (exit ${result.status}):\n${result.stderr}`,
  );
}
if (files.length > 0) {
  console.warn(
    `\nWARNING: ${files.length} file(s) need formatting with Prettier (run \`yarn format\`):`,
  );
  for (const f of files) {
    console.warn(`  ${f}`);
    if (process.env.GITHUB_ACTIONS)
      console.log(`::warning file=${f}::needs formatting, run "yarn format"`);
  }
  console.warn("");
} else if (result.status === 0) {
  console.log("Prettier: all files are formatted.");
}
