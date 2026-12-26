#!/usr/bin/env node
// Tells CI whether a change touches documentation only, so it can skip the browser smoke tests.
// Usage: git diff --name-only --no-renames -z A B | node tools/docs-only.mjs
// Prints "true" or "false".
import { fileURLToPath } from "node:url";

/** Files under docs/ that are built into the game: changing one can change what the browser shows. */
const BUILT_IN = [
  /^docs\/blueprint-spec\//,
  /^docs\/manual\//,
  /^docs\/schemas\//,
  /^docs\/spec\/world-map\.md$/,
  /^docs\/world-designs\/(best-practices|challenge-brief)\.md$/,
];

/** Documentation: anything else under docs/, and the Markdown files at the root. */
const isDoc = (path) =>
  (path.startsWith("docs/") || /^[^/]+\.md$/.test(path)) && !BUILT_IN.some((p) => p.test(path));

/** True when every changed path is documentation. An empty list is not: nothing is known then. */
export const isDocsOnly = (paths) => paths.length > 0 && paths.every(isDoc);

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  let input = "";
  for await (const chunk of process.stdin) input += chunk;
  console.log(String(isDocsOnly(input.split("\0").filter(Boolean))));
}
