// Dependency-free static server for the hand-test demo.
//   node examples/demo/serve.mjs            (after `yarn build`)   -> http://127.0.0.1:47320/
//   DEMO_PORT=48000 node examples/demo/serve.mjs
import http from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.DEMO_PORT || 47320);
const roots = [
  ["/dist/", join(here, "..", "..", "dist")],
  ["/pages/", join(here, "..", "..", "test", "fixtures", "pages")], // sample page images
  ["/", here],
];
const types = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".map": "application/json",
  ".svg": "image/svg+xml",
  ".css": "text/css",
};

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, `http://localhost:${port}`);
    const path = decodeURIComponent(
      url.pathname === "/" ? "/index.html" : url.pathname,
    );
    for (const [prefix, root] of roots) {
      if (!path.startsWith(prefix)) continue;
      const file = normalize(join(root, path.slice(prefix.length)));
      if (!file.startsWith(root)) break;
      try {
        const body = await readFile(file);
        res.writeHead(200, {
          "content-type": types[extname(file)] || "application/octet-stream",
          "cache-control": "no-store",
        });
        return res.end(body);
      } catch {
        continue;
      }
    }
    res.writeHead(404).end("not found");
  })
  .listen(port, "127.0.0.1", () =>
    console.log(`flipbook demo: http://127.0.0.1:${port}/  (Ctrl-C to stop)`),
  );
