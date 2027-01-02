// The hosted version of the game (SCR-2550): a small page whose worlds, models, pictures, sounds
// and fonts are files beside it, downloaded when needed. Used by vite.config.ts in `--mode web`.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { basename, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const BINARY = /\.(glb|woff2|mp3|ogg|wav|m4a|png|jpe?g|webp|svg)$/i;
const SOUND = /\.(mp3|ogg|wav|m4a)$/i;
const SHELVES = ["tutorial", "story", "challenge"];
const CATALOG = "virtual:shipped-worlds";

/** `name-<hash of the bytes>.ext`: a file that never changes can be kept by browsers for good. */
function hashedName(name, bytes) {
  const ext = extname(name);
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
  return `assets/${basename(name, ext)}-${hash}${ext}`;
}

/** Every file under `folder`, as paths with `/`, sorted. */
function filesUnder(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => relative(folder, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .sort();
}

/** JSON without its line breaks and indents; text that is not JSON stays as it is. */
export function minifyJson(text) {
  try {
    return JSON.stringify(JSON.parse(text));
  } catch {
    return text;
  }
}

/** One shipped world: its catalog entry, after writing its files with `emit`. */
function packWorld({ name, shelf, describe, emit }) {
  const folder = join(ROOT, "content", shelf, name);
  const files = {};
  const assets = {};
  const songs = {};
  let bytes = 0;
  for (const path of filesUnder(folder)) {
    if (/\.(json|world)$/.test(path)) {
      const text = minifyJson(readFileSync(join(folder, path), "utf8"));
      files[path] = text;
      bytes += Buffer.byteLength(text);
    } else if (BINARY.test(path)) {
      const data = readFileSync(join(folder, path));
      const url = `./${emit(`${name}-${basename(path)}`, data)}`;
      bytes += data.length;
      if (SOUND.test(path)) songs[path] = `${url}#${String(data.length)}`;
      else assets[path] = url;
    }
  }
  const id = `preset/${name}`;
  const { summary, light, maxPp, sounds } = describe(id, shelf, files, bytes);
  const pack = Buffer.from(JSON.stringify({ files, assets, songs }));
  return {
    id,
    shelf,
    bytes,
    summary,
    maxPp,
    // Where each of its sounds is, so that the Studio needs no download to list them (SCR-2611).
    sounds: sounds.map((clip) => ({ ...clip, url: songs[clip.path] })),
    light: Object.fromEntries(light.map((path) => [path, files[path]])),
    pack: `./${emit(`world-${name}.json`, pack)}`,
  };
}

/** The shipped worlds, as the module `virtual:shipped-worlds`. */
function catalog() {
  return {
    name: "nine-to-five:catalog",
    enforce: "pre",
    resolveId(source, importer) {
      if (source === CATALOG) return `\0${CATALOG}`;
      // The hosted page downloads the worlds instead of holding them.
      if (source === "./shipped" && importer?.endsWith("/app/worlds/bundled.ts"))
        return resolve(ROOT, "src/app/worlds/shipped.web.ts");
      return undefined;
    },
    async load(id) {
      if (id !== `\0${CATALOG}`) return undefined;
      // The game's own code works out what the lists show, so both versions show the same.
      const { module } = await runnerImport("/src/app/worlds/catalog-entry.ts", {
        root: ROOT,
        configFile: false,
        logLevel: "error",
      });
      const emit = (name, source) => {
        const fileName = hashedName(name, source);
        this.emitFile({ type: "asset", fileName, source });
        return fileName;
      };
      const worlds = SHELVES.flatMap((shelf) =>
        readdirSync(join(ROOT, "content", shelf), { withFileTypes: true })
          .filter((entry) => entry.isDirectory())
          .map((entry) =>
            packWorld({ name: entry.name, shelf, describe: module.catalogEntry, emit }),
          ),
      ).sort((a, b) => a.id.localeCompare(b.id));
      return `export default ${JSON.stringify(worlds)};`;
    },
  };
}

/** Every `?inline` binary file (a data URL in the single file) becomes a file beside the page. */
function filesBeside() {
  return {
    name: "nine-to-five:files-beside",
    enforce: "pre",
    load(id) {
      const [file = "", query] = id.split("?");
      if (query !== "inline" || !BINARY.test(file)) return undefined;
      const source = readFileSync(file);
      const fileName = hashedName(basename(file), source);
      this.emitFile({ type: "asset", fileName, source });
      // The size follows the address, for the sound lists.
      return `export default ${JSON.stringify(`./${fileName}#${String(source.length)}`)};`;
    },
  };
}

/** Headers for hosts that read `_headers` (Cloudflare Pages): hashed files are kept for good. */
function headers() {
  return {
    name: "nine-to-five:headers",
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "_headers",
        source: "/assets/*\n  Cache-Control: public, max-age=31536000, immutable\n",
      });
    },
  };
}

/** The plugins of the hosted build. */
export function hosted() {
  return [catalog(), filesBeside(), headers()];
}
