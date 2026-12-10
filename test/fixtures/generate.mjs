// Generates deterministic SVG page fixtures. Run: node fixtures/generate.mjs
// Output is committed; regenerate only if the fixture design changes.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "pages");
mkdirSync(out, { recursive: true });

const hue = (n) => (n * 47) % 360;

function page(n, w, h, label) {
  const bg = `hsl(${hue(n)}, 55%, 78%)`;
  const fg = `hsl(${hue(n)}, 60%, 22%)`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<rect width="${w}" height="${h}" fill="${bg}"/>
<rect x="${w * 0.05}" y="${h * 0.04}" width="${w * 0.9}" height="${h * 0.92}" fill="none" stroke="${fg}" stroke-width="${w / 50}"/>
<line x1="0" y1="0" x2="${w}" y2="${h}" stroke="${fg}" stroke-width="${w / 100}"/>
<text x="${w / 2}" y="${h / 2}" font-family="Helvetica, Arial, sans-serif" font-size="${w / 3}" text-anchor="middle" dominant-baseline="central" fill="${fg}">${label}${n}</text>
</svg>
`;
}

const pad = (n) => String(n).padStart(2, "0");
for (let n = 1; n <= 16; n++) {
  writeFileSync(join(out, `page-${pad(n)}.svg`), page(n, 400, 600, ""));
  writeFileSync(join(out, `hires-${pad(n)}.svg`), page(n, 800, 1200, "HR"));
  writeFileSync(join(out, `wide-${pad(n)}.svg`), page(n, 600, 400, "W"));
}
// a tiny 1x1 image used where only "an image" is needed
writeFileSync(
  join(out, "loading.svg"),
  `<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><circle cx="20" cy="20" r="15" fill="gray"/></svg>\n`,
);
console.log("fixtures written to", out);
