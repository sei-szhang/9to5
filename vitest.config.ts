import { defineConfig } from "vitest/config";

/** Modules held to the domain coverage target (doc 10 §3). */
const DOMAIN_THRESHOLD = { lines: 85 };

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify("test"),
    __BUILD_HASH__: JSON.stringify("test"),
  },
  assetsInclude: ["**/*.gz"],
  test: {
    environment: "node",
    include: ["src/**/*.test.ts", "test/**/*.test.ts"],
    reporters: ["default", "junit"],
    outputFile: { junit: "junit.xml" },
    benchmark: { include: ["test/perf/**/*.bench.ts"] },
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "text", "cobertura", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/index.ts",
        "src/**/*.d.ts",
        "src/importer/worker.ts",
        // Browser-bound code (IndexedDB, WebGL, workers, DOM). Verified in real Chrome by
        // `npm run spikes` and the smoke checklist; see docs/decisions-log.md (D-009).
        "src/app/main.tsx",
        "src/app/composition-root.ts",
        "src/app/download.ts",
        "src/app/diagnostics/**",
        "src/platform/capabilities.ts",
        "src/platform/clock.ts",
        "src/platform/idb.ts",
        "src/platform/storage-idb.ts",
        "src/platform/ocr-tesseract.ts",
      ],
      thresholds: {
        lines: 70,
        "src/core/**": DOMAIN_THRESHOLD,
        "src/importer/**": DOMAIN_THRESHOLD,
        "src/world/**": DOMAIN_THRESHOLD,
        "src/sim/**": DOMAIN_THRESHOLD,
        "src/content/**": DOMAIN_THRESHOLD,
        "src/rules/**": DOMAIN_THRESHOLD,
      },
    },
  },
});
