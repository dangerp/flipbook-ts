import spinnerSvg from "../assets/spinner.svg?raw";
import type { FlipbookOptions, ResolvedOptions } from "./types";

const spinner =
  "data:image/svg+xml;base64," + btoa(unescape(encodeURIComponent(spinnerSvg)));

/** Defaults identical to the legacy component's prop defaults. Functions so arrays are never shared. */
const defaults: { [K in keyof ResolvedOptions]: () => ResolvedOptions[K] } = {
  pages: () => [],
  pagesHiRes: () => [],
  flipDuration: () => 1000,
  zoomDuration: () => 500,
  zooms: () => [1, 2, 4],
  perspective: () => 2400,
  nPolygons: () => 10,
  ambient: () => 0.4,
  gloss: () => 0.6,
  swipeMin: () => 3,
  singlePage: () => false,
  forwardDirection: () => "right",
  centering: () => true,
  startPage: () => null,
  loadingImage: () => spinner,
  clickToZoom: () => true,
  dragToFlip: () => true,
  wheel: () => "scroll",
  motion: () => "auto",
  label: () => "Book",
  keyboard: () => false,
};

export const OPTION_NAMES = Object.keys(defaults) as (keyof ResolvedOptions)[];

/**
 * Fill in defaults. Like Vue props: only `undefined` means "not given"; `null` is a value
 * (`zooms: null` disables zooming, `startPage: null` means none).
 */
export function resolveOptions(
  input: Partial<FlipbookOptions>,
): ResolvedOptions {
  const out: Record<string, unknown> = {};
  for (const name of OPTION_NAMES) {
    const given = (input as Record<string, unknown>)[name];
    out[name] = given === undefined ? defaults[name]() : given;
  }
  return out as unknown as ResolvedOptions;
}

type Kind = "array" | "number" | "boolean" | "string";
const kinds: Partial<Record<keyof ResolvedOptions, Kind>> = {
  pages: "array",
  pagesHiRes: "array",
  flipDuration: "number",
  zoomDuration: "number",
  perspective: "number",
  nPolygons: "number",
  ambient: "number",
  gloss: "number",
  swipeMin: "number",
  singlePage: "boolean",
  centering: "boolean",
  loadingImage: "string",
  clickToZoom: "boolean",
  dragToFlip: "boolean",
  wheel: "string",
  label: "string",
  keyboard: "boolean",
};

function kindOf(v: unknown): string {
  return Array.isArray(v) ? "array" : typeof v;
}

/**
 * Problems with the given options, as human readable messages (never throws; the legacy component only
 * warned, in development builds, and carried on). `required` = the `pages` check of the constructor.
 */
export function validateOptions(
  input: Partial<FlipbookOptions>,
  { required = true } = {},
): string[] {
  const problems: string[] = [];
  const given = input as Record<string, unknown>;
  if (required && given.pages === undefined)
    problems.push('missing required option "pages"');
  for (const [name, kind] of Object.entries(kinds)) {
    const v = given[name];
    if (v === undefined || v === null) continue;
    if (kindOf(v) !== kind)
      problems.push(`option "${name}" should be ${kind}, got ${kindOf(v)}`);
  }
  const fd = given.forwardDirection;
  if (fd !== undefined && fd !== "left" && fd !== "right") {
    problems.push(
      `option "forwardDirection" should be "left" or "right", got ${JSON.stringify(fd)}`,
    );
  }
  const motion = given.motion;
  if (
    motion !== undefined &&
    motion !== "auto" &&
    motion !== "full" &&
    motion !== "reduced"
  ) {
    problems.push(
      `option "motion" should be "auto", "full" or "reduced", got ${JSON.stringify(motion)}`,
    );
  }
  const zooms = given.zooms;
  if (zooms !== undefined && zooms !== null && !Array.isArray(zooms)) {
    problems.push(
      `option "zooms" should be an array or null, got ${kindOf(zooms)}`,
    );
  }
  const start = given.startPage;
  if (start !== undefined && start !== null && typeof start !== "number") {
    problems.push(
      `option "startPage" should be a number or null, got ${kindOf(start)}`,
    );
  }
  return problems;
}

/** Like Vue props: only the given names; `undefined` resets a name to its default. */
export function resolvePartial(
  input: Partial<FlipbookOptions>,
): Partial<ResolvedOptions> {
  const out: Record<string, unknown> = {};
  for (const name of OPTION_NAMES) {
    if (!Object.prototype.hasOwnProperty.call(input, name)) continue;
    const given = (input as Record<string, unknown>)[name];
    out[name] = given === undefined ? defaults[name]() : given;
  }
  return out as Partial<ResolvedOptions>;
}
