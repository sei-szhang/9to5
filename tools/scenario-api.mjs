// Local scenario API used by `npm run serve` (tools/serve.mjs): lists the folders of content/user/,
// opens that folder in the file explorer and deletes a scenario folder. A built 9to5.html embeds
// content/ at build time, so this is how Refresh, "Open folder" and Delete reach the disk.
import { execFile } from "node:child_process";
import { mkdir, readdir, readFile, rm } from "node:fs/promises";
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

/** Deletes `<dir>/<name>`; false when the name is not a plain folder name. */
export async function deleteFolder(name, dir = USER_DIR) {
  if (!NAME.test(name)) return false;
  await rm(join(dir, name), { recursive: true, force: true });
  return true;
}

/** Opens a folder in the platform's file explorer. */
export async function openInExplorer(dir = USER_DIR, run = execFile) {
  await mkdir(dir, { recursive: true });
  const command =
    process.platform === "win32" ? "explorer" : process.platform === "darwin" ? "open" : "xdg-open";
  run(command, [dir], () => undefined).unref?.();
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
  res.setHeader("access-control-allow-methods", "GET, POST, DELETE, OPTIONS");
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
  } else if (req.method === "POST" && url.pathname === "/api/open-folder") {
    await openInExplorer(dir, options.run);
    json(200, { ok: true });
  } else if (req.method === "DELETE" && url.pathname.startsWith("/api/scenarios/")) {
    const name = decodeURIComponent(url.pathname.slice("/api/scenarios/".length));
    json((await deleteFolder(name, dir)) ? 200 : 400, { ok: true });
  } else {
    json(404, { error: "Not found" });
  }
  return true;
}
