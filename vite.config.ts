import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** Output file name of the single-file build (doc 02 §7). */
const OUTPUT_HTML = "9to5.html";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

/** Runs a git command; undefined outside a repository, before the first commit or without git. */
function git(args: string): string | undefined {
  try {
    return execSync(`git ${args}`, {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return undefined;
  }
}

/** Short git hash of HEAD (with "-dirty" for uncommitted changes), or "dev" without git. */
function buildHash(): string {
  const hash = git("rev-parse --short=7 HEAD");
  if (!hash) return "dev";
  return git("status --porcelain") ? `${hash}-dirty` : hash;
}

/** Build time in UTC, `YYYY-MM-DD HH:MM UTC` (human feedback: show when the file was built). */
function buildDate(): string {
  return `${new Date().toISOString().slice(0, 16).replace("T", " ")} UTC`;
}

/**
 * Puts the logo's sizes into the page itself (doc 09 §8): Vite would write them as files beside it,
 * which the single file cannot have. The web build also has the home screen icon as a file, since
 * phones fetch it by address.
 */
function icons(web: boolean): Plugin {
  const read = (file: string): Buffer =>
    readFileSync(new URL(`./src/ui/brand/${file}`, import.meta.url));
  return {
    name: "nine-to-five:icons",
    transformIndexHtml: {
      order: "pre",
      handler: (html) =>
        html.replace(
          /\.\/src\/ui\/brand\/([\w-]+\.(svg|png))/g,
          (_all, file: string, ext: string) => {
            if (web && file === "logo-180.png") return "./apple-touch-icon.png";
            const type = ext === "svg" ? "image/svg+xml" : "image/png";
            return `data:${type};base64,${read(file).toString("base64")}`;
          },
        ),
    },
    generateBundle() {
      if (web)
        this.emitFile({
          type: "asset",
          fileName: "apple-touch-icon.png",
          source: read("logo-180.png"),
        });
    },
  };
}

const MEDIA_SRC = "media-src data: blob:";

/** In the web build, a sound file larger than this is downloaded when it plays (SCR-1280). */
const SONG_BYTES = 200_000;

/**
 * The web build (`--mode web`, published on GitHub Pages): long sounds are files in `audio/`
 * beside the page, imported as `./audio/<name>#<bytes>` instead of a data URL. Names do not change
 * with the content, so a page left open across a publish still finds its songs.
 */
function songsBesideThePage(): Plugin {
  const taken = new Map<string, string>();
  return {
    name: "nine-to-five:songs",
    enforce: "pre",
    load(id) {
      const [file = "", query] = id.split("?");
      if (query !== "inline" || !/\.(mp3|ogg|wav|m4a)$/i.test(file)) return undefined;
      const bytes = readFileSync(file);
      if (bytes.length <= SONG_BYTES) return undefined;
      const world = /\/content\/(?:test|themed)\/([^/]+)\//.exec(file)?.[1];
      const name = `audio/${world ? `${world}-` : ""}${basename(file)}`;
      if ((taken.get(name) ?? file) !== file) this.error(`Two songs would be named ${name}.`);
      taken.set(name, file);
      this.emitFile({ type: "asset", fileName: name, source: bytes });
      return `export default ${JSON.stringify(`./${name}#${String(bytes.length)}`)};`;
    },
    // The page may then play files from its own site, and from nowhere else.
    transformIndexHtml: {
      order: "post",
      handler: (html) => html.replace(MEDIA_SRC, "media-src 'self' data: blob:"),
    },
  };
}

/**
 * Content Security Policy for the built file (doc 02 §8). `connect-src` allows any http(s)
 * origin because the LLM endpoint is configured at run time in Settings, after the policy is
 * fixed; see docs/history/decisions-log.md.
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline' blob:",
  "worker-src blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  // The built-in tracks are data URLs, and the editor previews a sound from a blob (SCR-821).
  MEDIA_SRC,
  "connect-src 'self' data: blob: http: https:",
  // The styles' fonts are data URLs.
  "font-src data:",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

/** Adds the CSP meta tag to the production build only (the dev server needs websockets). */
function contentSecurityPolicy(): Plugin {
  return {
    name: "nine-to-five:csp",
    apply: "build",
    transformIndexHtml: (html) =>
      html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      ),
  };
}

/** Renames the emitted index.html to 9to5.html. */
function renameHtml(): Plugin {
  return {
    name: "nine-to-five:rename-html",
    enforce: "post",
    generateBundle(_options, bundle) {
      const html = bundle["index.html"];
      if (html) {
        html.fileName = OUTPUT_HTML;
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_HASH__: JSON.stringify(buildHash()),
    __BUILD_DATE__: JSON.stringify(buildDate()),
  },
  assetsInclude: ["**/*.gz", "**/*.glb"],
  // Classic workers: Chrome refuses module workers from blob: URLs on file:// (D-061).
  worker: { format: "iife" },
  build: {
    target: "es2022",
    outDir: mode === "web" ? "dist/web" : "dist",
    emptyOutDir: true,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    chunkSizeWarningLimit: 30_000,
    reportCompressedSize: false,
  },
  plugins: [
    icons(mode === "web"),
    mode === "web" && songsBesideThePage(),
    contentSecurityPolicy(),
    viteSingleFile({ removeViteModuleLoader: true }),
    renameHtml(),
  ],
  // Saving into content/user/ (a connected folder) must not hot-reload the page and lose edits.
  server: { port: 5173, watch: { ignored: ["**/content/user/**"] } },
}));
