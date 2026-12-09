// Zero-dependency static server for the landing page.
// Serves the built `dist/` folder and the three.js ES module from node_modules.
// It deliberately avoids Vite's resolver, which spawns child processes.
import http from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(fileURLToPath(new URL(".", import.meta.url)));
const port = Number(process.env.PORT ?? 5180);

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

// URL prefix -> directory on disk
const mounts = [
  ["/vendor/three/", join(root, "node_modules", "three", "build") + sep],
  ["/", join(root, "dist") + sep],
];

async function serveFile(res, file) {
  const body = await readFile(file);
  res.writeHead(200, {
    "Content-Type": types[extname(file)] ?? "application/octet-stream",
    "Cache-Control": "no-cache",
  });
  res.end(body);
}

http
  .createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      let pathname = decodeURIComponent(url.pathname);
      if (pathname.endsWith("/")) pathname += "index.html";

      for (const [prefix, dir] of mounts) {
        if (!pathname.startsWith(prefix)) continue;
        const rel = pathname.slice(prefix.length);
        const file = normalize(join(dir, rel));
        if (!file.startsWith(dir)) break; // path traversal guard
        const info = await stat(file).catch(() => null);
        if (info?.isFile()) return serveFile(res, file);
      }
      res.writeHead(404, { "Content-Type": "text/plain" });
      res.end("Not found");
    } catch (err) {
      res.writeHead(500, { "Content-Type": "text/plain" });
      res.end(String(err));
    }
  })
  .listen(port, "127.0.0.1", () => {
    console.log(`Nungu Vandi landing: http://127.0.0.1:${port}/`);
  });
