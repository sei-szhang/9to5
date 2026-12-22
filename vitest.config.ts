import { defineConfig } from "vitest/config";

/** Modules held to the domain coverage target (doc 10 §3). */
const DOMAIN_THRESHOLD = { lines: 85 };

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify("test"),
    __USER_CONTENT_DIR__: JSON.stringify("/repo/content/user"),
    __BUILD_HASH__: JSON.stringify("test"),
    __BUILD_DATE__: JSON.stringify(""),
  },
  assetsInclude: ["**/*.gz", "**/*.glb"],
  test: {
    environment: "node",
    // Two projects: unit/golden tests (default) and timing budgets (`npm run test:perf`, D-030).
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          // Scenario and e2e tests load whole scenarios, and a CI shard with coverage runs them
          // several times slower than a laptop; 5 s, 20 s and 30 s each flaked (#112, D-630).
          // A generous limit costs nothing unless a test hangs, so test files do not override it.
          testTimeout: 60_000,
          hookTimeout: 60_000,
          include: ["src/**/*.test.ts", "test/**/*.test.ts"],
          exclude: ["test/perf/**"],
        },
      },
      { extends: true, test: { name: "perf", include: ["test/perf/**/*.perf.test.ts"] } },
    ],
    reporters: ["default", "junit"],
    outputFile: { junit: "junit.xml" },
    coverage: {
      provider: "v8",
      reporter: ["text-summary", "text", "cobertura", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "src/**/*.test.ts",
        "src/**/index.ts",
        "src/**/*.d.ts",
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
        "src/platform/code-runner.ts",
        "src/platform/files.ts",
        "src/platform/blueprint-folder.ts",
        // WebGL and DOM wiring of Play mode; verified in Chrome by the play smoke check (D-037).
        "src/render/renderer.ts",
        "src/render/meshes.ts",
        "src/render/props.ts",
        "src/render/plaques.ts",
        "src/render/character.ts",
        "src/game/session.ts",
      ],
      // Sharded CI runs (SHARDED=1) each see only part of the tests; the merge job enforces these.
      thresholds: process.env.SHARDED
        ? {}
        : {
            lines: 70,
            "src/core/**": DOMAIN_THRESHOLD,
            "src/plan/**": DOMAIN_THRESHOLD,
            "src/world/**": DOMAIN_THRESHOLD,
            "src/sim/**": DOMAIN_THRESHOLD,
            "src/content/**": DOMAIN_THRESHOLD,
            "src/rules/**": DOMAIN_THRESHOLD,
          },
    },
  },
});
