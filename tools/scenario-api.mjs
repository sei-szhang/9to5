// Local scenario API used by `npm run serve` (tools/serve.mjs) and `npm run dev` (vite.config.ts):
// lists the folders of content/user/, writes files into one and deletes one. A built 9to5.html
// embeds content/ at build time, so this is how Refresh, Save, Import and Delete reach the disk.
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const USER_DIR = resolve(fileURLToPath(new URL("../content/user", import.meta.url)));

/** A scenario folder name: letters, digits, dot, dash, underscore. */
const NAME = /^[\w][\w.-]*$/;

/** Pages allowed to call the API: the file:// page (origin "null") and localhost. */
export function originAllowed(origin) {
  return (
    origin === undefined ||
    origin === "null" ||
    /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
  );
}

/** Every folder of `dir` as { id, files: name → parsed JSON, assets: path → base64 }. */
export async function listFolders(dir = USER_DIR, prefix = "user") {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
  const folders = [];
  for (const entry of entries.filter((e) => e.isDirectory() && NAME.test(e.name))) {
    const base = join(dir, entry.name);
    const files = {};
    const assets = {};
    for (const f of await readdir(base, { withFileTypes: true })) {
      if (f.isFile() && f.name.endsWith(".json")) {
        try {
          files[f.name] = JSON.parse(await readFile(join(base, f.name), "utf8"));
        } catch {
          /* invalid JSON: the scenario lists the file as missing */
        }
      }
    }
    try {
      for (const g of await readdir(join(base, "furnishing-assets"))) {
        if (g.endsWith(".glb")) {
          assets[`furnishing-assets/${g}`] = (
            await readFile(join(base, "furnishing-assets", g))
          ).toString("base64");
        }
      }
    } catch {
      /* no assets folder */
    }
    folders.push({ id: `${prefix}/${entry.name}`, files, assets });
  }
  return folders.sort((a, b) => a.id.localeCompare(b.id));
}

/** Deletes `<dir>/<name>` with everything in it; false when the name is not a plain folder name. */
export async function deleteFolder(name, dir = USER_DIR) {
  if (!NAME.test(name)) return false;
  await rm(join(dir, name), { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
  // Report a folder that is still there (a locked file, say) instead of claiming success.
  const left = await stat(join(dir, name)).then(
    () => true,
    () => false,
  );
  if (left) throw new Error(`Could not delete everything in ${name}.`);
  return true;
}

const JSON_NAME = /^[\w][\w.-]*\.json$/;
const ASSET = /^furnishing-assets\/[\w][\w.-]*\.glb$/;

/**
 * Writes files into `<dir>/<name>`: `files` maps JSON file names to text, `assets` maps
 * `furnishing-assets/x.glb` to base64. Other names are refused; false when the name or any file name is bad.
 */
export async function writeFolder(name, body, dir = USER_DIR) {
  if (!NAME.test(name) || typeof body !== "object" || body === null) return false;
  const files = body.files ?? {};
  const assets = body.assets ?? {};
  const fileNames = Object.keys(files);
  const assetNames = Object.keys(assets);
  if (!fileNames.every((n) => JSON_NAME.test(n) && typeof files[n] === "string")) return false;
  if (!assetNames.every((n) => ASSET.test(n) && typeof assets[n] === "string")) return false;
  const base = join(dir, name);
  await mkdir(base, { recursive: true });
  for (const n of fileNames) await writeFile(join(base, n), files[n], "utf8");
  if (assetNames.length > 0) await mkdir(join(base, "furnishing-assets"), { recursive: true });
  for (const n of assetNames) await writeFile(join(base, n), Buffer.from(assets[n], "base64"));
  return true;
}

/** Reads a request body as JSON (at most 256 MB); undefined when it is not JSON. */
async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 256 * 1024 * 1024) return undefined;
    chunks.push(chunk);
  }
  try {
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    return undefined;
  }
}

/** Handles `/api/...`; returns true when the request was an API call. */
export async function handleApi(req, res, url, options = {}) {
  if (!url.pathname.startsWith("/api/")) return false;
  const origin = req.headers.origin;
  if (!originAllowed(origin)) {
    res.writeHead(403).end();
    return true;
  }
  res.setHeader("access-control-allow-origin", origin ?? "*");
  res.setHeader("access-control-allow-methods", "GET, PUT, DELETE, OPTIONS");
  if (req.method === "OPTIONS") {
    res.writeHead(204).end();
    return true;
  }
  const json = (code, body) => {
    res.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(body));
  };
  const dir = options.dir ?? USER_DIR;
  if (req.method === "GET" && url.pathname === "/api/scenarios") {
    json(200, { folders: await listFolders(dir) });
  } else if (req.method === "PUT" && url.pathname.startsWith("/api/scenarios/")) {
    const name = decodeURIComponent(url.pathname.slice("/api/scenarios/".length));
    json((await writeFolder(name, await readJson(req), dir)) ? 200 : 400, { ok: true });
  } else if (req.method === "DELETE" && url.pathname.startsWith("/api/scenarios/")) {
    const name = decodeURIComponent(url.pathname.slice("/api/scenarios/".length));
    try {
      json((await deleteFolder(name, dir)) ? 200 : 400, { ok: true });
    } catch (e) {
      json(500, { error: e instanceof Error ? e.message : "Delete failed." });
    }
  } else {
    json(404, { error: "Not found" });
  }
  return true;
}
