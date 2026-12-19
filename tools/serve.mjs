// Minimal static file server for `npm run serve` (doc 02 §7). Binds to localhost only. Also serves
// the local scenario API (tools/scenario-api.mjs): live Refresh, "Open folder" and Delete.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { handleApi } from "./scenario-api.mjs";

const root = resolve(process.argv[2] ?? "dist");
const port = Number(process.argv[3] ?? 5173);
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".json": "application/json",
};

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  if (await handleApi(req, res, url)) return;
  const urlPath = decodeURIComponent(url.pathname);
  const relative = urlPath === "/" ? "9to5.html" : urlPath.slice(1);
  const file = normalize(join(root, relative));
  if (!file.startsWith(root)) {
    res.writeHead(403).end();
    return;
  }
  try {
    const body = await readFile(file);
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream" });
    res.end(body);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(port, "127.0.0.1", () => {
  console.log(`9to5 served from ${root} at http://localhost:${port}/`);
});
