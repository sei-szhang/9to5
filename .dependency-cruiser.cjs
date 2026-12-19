/** Module boundaries from doc 02 §3, as required by doc 10 §2 (ADR-005). */
module.exports = {
  forbidden: [
    {
      name: "core-is-pure",
      severity: "error",
      from: { path: "^src/core/" },
      to: { path: "^src/(?!core)|three|preact" },
    },
    {
      name: "domain-no-dom-libs",
      severity: "error",
      from: { path: "^src/(importer|plan|world|sim|content|rules|workweek)/" },
      to: { path: "three|preact|^src/(render|ui|editor|game|platform|app)" },
    },
    {
      name: "content-is-leaf",
      severity: "error",
      from: { path: "^src/content/" },
      to: { path: "^src/(?!core|content)" },
    },
    {
      name: "rules-scope",
      severity: "error",
      from: { path: "^src/rules/" },
      to: { path: "^src/(?!core|content|world|rules)" },
    },
    {
      name: "ui-core-types-only",
      severity: "error",
      from: { path: "^src/ui/" },
      to: { path: "three|^src/(?!core|ui)" },
    },
    {
      name: "render-scope",
      severity: "error",
      from: { path: "^src/render/" },
      to: { path: "preact|^src/(?!core|world|render)" },
    },
    {
      name: "sim-scope",
      severity: "error",
      from: { path: "^src/sim/" },
      to: { path: "^src/(?!core|world|sim)" },
    },
    {
      name: "world-scope",
      severity: "error",
      from: { path: "^src/world/" },
      to: { path: "^src/(?!core|world)" },
    },
    {
      name: "importer-scope",
      severity: "error",
      from: { path: "^src/importer/" },
      to: { path: "^src/(?!core|importer)" },
    },
    {
      name: "workweek-scope",
      severity: "error",
      from: { path: "^src/workweek/" },
      to: { path: "^src/(?!core|plan|world|workweek)" },
    },
    {
      name: "plan-scope",
      severity: "error",
      from: { path: "^src/plan/" },
      to: { path: "^src/(?!core|plan)" },
    },
    {
      name: "editor-not-game",
      severity: "error",
      from: { path: "^src/editor/" },
      to: { path: "^src/(game|sim)" },
    },
    {
      name: "game-not-editor",
      severity: "error",
      from: { path: "^src/game/" },
      to: { path: "^src/(editor|importer)" },
    },
    {
      name: "platform-is-adapter",
      severity: "error",
      from: { path: "^src/platform/" },
      to: { path: "^src/(editor|game|render|sim|world|importer|rules|app|ui)" },
    },
    {
      name: "public-api-only",
      severity: "error",
      from: { path: "^src/([^/]+)/" },
      // The importer worker entry is a separate bundle, loaded with `?worker&inline` (D-061).
      to: {
        path: "^src/([^/]+)/(?!index\\.ts$).+",
        pathNot: ["^src/$1/", "^src/importer/worker\\.ts$"],
      },
    },
    { name: "no-circular", severity: "error", from: {}, to: { circular: true } },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default"],
    },
    exclude: { path: "\\.test\\.ts$" },
  },
};
