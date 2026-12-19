import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";
import { handleApi } from "./tools/scenario-api.mjs";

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
 * Content Security Policy for the built file (doc 02 §8). `connect-src` allows any http(s)
 * origin because the LLM endpoint is configured at run time in Settings, after the policy is
 * fixed; see docs/decisions-log.md. `wasm-unsafe-eval` is needed by the OCR engine (ADR-009).
 */
const CSP = [
  "default-src 'none'",
  "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval' blob:",
  "worker-src blob:",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "connect-src 'self' data: blob: http: https:",
  "font-src 'none'",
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

/**
 * The local scenario API (list, save, import and delete `content/user/`) on the dev server too, so
 * `npm run dev` has live Refresh, Save and Delete as well as hot reload of the code.
 */
function scenarioApi(): Plugin {
  return {
    name: "nine-to-five:scenario-api",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const url = new URL(req.url ?? "/", "http://x");
        handleApi(req, res, url).then((handled) => {
          if (!handled) next();
        }, next);
      });
    },
  };
}

export default defineConfig({
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __USER_CONTENT_DIR__: JSON.stringify(fileURLToPath(new URL("./content/user", import.meta.url))),
    __BUILD_HASH__: JSON.stringify(buildHash()),
    __BUILD_DATE__: JSON.stringify(buildDate()),
  },
  assetsInclude: ["**/*.gz", "**/*.glb"],
  // Classic workers: Chrome refuses module workers from blob: URLs on file:// (D-061).
  worker: { format: "iife" },
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    chunkSizeWarningLimit: 30_000,
    reportCompressedSize: false,
  },
  plugins: [
    contentSecurityPolicy(),
    viteSingleFile({ removeViteModuleLoader: true }),
    renameHtml(),
    scenarioApi(),
  ],
  // Saving into content/user/ must not hot-reload the page and lose unsaved edits in other tabs.
  server: { port: 5173, watch: { ignored: ["**/content/user/**"] } },
});
