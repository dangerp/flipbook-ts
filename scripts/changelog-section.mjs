// Prints the CHANGELOG.md section of one version (for the GitHub release description).
//   node scripts/changelog-section.mjs 0.2.0
// Exits with an error when the version has no section, so a release cannot go out without release notes.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** The text under `## [version]` up to the next `## ` heading, trimmed; null if there is no such heading. */
export function sectionFor(markdown, version) {
  const lines = markdown.split("\n");
  const start = lines.findIndex((l) => l.startsWith(`## [${version}]`));
  if (start === -1) return null;
  const end = lines.findIndex((l, i) => i > start && l.startsWith("## "));
  const body = lines
    .slice(start + 1, end === -1 ? undefined : end)
    .join("\n")
    .trim();
  return body === "" ? null : body;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = process.argv[2];
  if (!version) {
    console.error("usage: node scripts/changelog-section.mjs <version>");
    process.exit(2);
  }
  const section = sectionFor(
    readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8"),
    version,
  );
  if (section === null) {
    console.error(
      `CHANGELOG.md has no (non-empty) section "## [${version}]"; add it before releasing.`,
    );
    process.exit(1);
  }
  console.log(section);
}
