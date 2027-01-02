import { defineConfig } from "vitest/config";

/**
 * The least share of lines each module's tests must run (doc 10 §3), set just under what they ran
 * when this was written. Raise one when its tests improve; never lower one to get a green run.
 */
const MIN_LINES = {
  app: 45.5,
  core: 97.5,
  game: 40,
  plan: 93.5,
  platform: 52,
  render: 90,
  sim: 98,
  ui: 36,
  workweek: 94.9,
  world: 98.5,
};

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
          // World and e2e tests load whole worlds, and a CI shard with coverage runs them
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
      reporter: ["text-summary", "text", "cobertura", "html", "json-summary"],
      include: ["src/**/*.{ts,tsx}"],
      // Browser-only code (screens, WebGL, IndexedDB) counts too, though the browser smoke test is
      // what runs most of it: an untested file shows as untested.
      exclude: ["src/**/*.test.ts", "src/**/index.ts", "src/**/*.d.ts"],
      // Sharded CI runs (SHARDED=1) each see only part of the tests; the merge job enforces these.
      thresholds: process.env.SHARDED
        ? {}
        : {
            lines: 67.5,
            ...Object.fromEntries(
              Object.entries(MIN_LINES).map(([name, lines]) => [`src/${name}/**`, { lines }]),
            ),
          },
    },
  },
});
