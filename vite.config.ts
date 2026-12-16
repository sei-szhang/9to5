import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

/** Output file name of the single-file build (doc 02 §7). */
const OUTPUT_HTML = "9to5.html";

const pkg = JSON.parse(readFileSync(new URL("./package.json", import.meta.url), "utf8")) as {
  version: string;
};

/** Short git hash of HEAD, or "dev" outside a repository or before the first commit. */
function buildHash(): string {
  try {
    const dirty = execSync("git status --porcelain", { encoding: "utf8" }).trim() !== "";
    const hash = execSync("git rev-parse --short=10 HEAD", { encoding: "utf8" }).trim();
    return dirty ? `${hash}-dirty` : hash;
  } catch {
    return "dev";
  }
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

export default defineConfig({
  base: "./",
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __BUILD_HASH__: JSON.stringify(buildHash()),
  },
  assetsInclude: ["**/*.gz"],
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
  ],
  server: { port: 5173 },
});
