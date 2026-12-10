import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { sectionFor } from "./changelog-section.mjs";

const md = [
  "# Changelog",
  "",
  "## [0.2.0] - 2026-01-02",
  "",
  "two",
  "",
  "## [0.1.0] - 2026-01-01",
  "one",
  "",
].join("\n");

describe("sectionFor", () => {
  it("returns the body of one version, up to the next heading", () => {
    expect(sectionFor(md, "0.2.0")).toBe("two");
    expect(sectionFor(md, "0.1.0")).toBe("one");
  });
  it("returns null for a missing or empty section", () => {
    expect(sectionFor(md, "0.3.0")).toBeNull();
    expect(sectionFor("## [1.0.0]\n\n## [0.9.0]\nx", "1.0.0")).toBeNull();
  });
  it("does not match a version that only starts the same", () => {
    expect(sectionFor("## [0.1.10] - x\nten", "0.1.1")).toBeNull();
  });
  it("finds the current package version in the real changelog", () => {
    const { version } = JSON.parse(
      readFileSync(new URL("../package.json", import.meta.url), "utf8"),
    );
    expect(
      sectionFor(
        readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8"),
        version,
      ),
    ).not.toBeNull();
  });
});
