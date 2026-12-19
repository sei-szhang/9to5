#!/usr/bin/env node
// Fails when the repository would build differently on a case-insensitive file system
// (Windows, macOS):
//  1. two tracked paths differ only in letter case;
//  2. two modules in one folder share a name up to case and extension (`Scorecard.tsx` and
//     `scorecard.ts`), so an extensionless import such as `./Scorecard` is ambiguous;
//  3. a relative import does not match the exact case of the file it resolves to.
// Usage: node tools/check-paths.mjs
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join, posix } from "node:path";

const MODULE_EXT = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs", ".cjs", ".d.ts"];
const files = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" })
  .split("\0")
  .filter(Boolean);
const tracked = new Set(files);
const problems = [];

/** `a/b.test.ts` → `a/b.test`; `a/b.d.ts` → `a/b`; non-modules → undefined. */
function stem(path) {
  if (path.endsWith(".d.ts")) return path.slice(0, -5);
  const ext = MODULE_EXT.find((e) => path.endsWith(e));
  return ext ? path.slice(0, -ext.length) : undefined;
}

// 1. Paths equal up to case.
const byLower = new Map();
for (const f of files) {
  const k = f.toLowerCase();
  const other = byLower.get(k);
  if (other) problems.push(`Paths differ only in case: ${other} and ${f}`);
  else byLower.set(k, f);
}

// 2. Module names equal up to case and extension in one folder.
const stems = new Map();
for (const f of files) {
  const s = stem(f);
  if (s === undefined) continue;
  const k = s.toLowerCase();
  const seen = stems.get(k);
  if (seen && stem(seen) !== s)
    problems.push(`Module names collide on case-insensitive disks: ${seen} and ${f}`);
  else if (!seen) stems.set(k, f);
}

// 3. Relative imports must match the file's exact case.
const IMPORT =
  /(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+|\brequire\s*\(\s*)["'](\.{1,2}\/[^"']+)["']/g;
const candidates = (base) => [
  base,
  ...MODULE_EXT.map((e) => base + e),
  ...MODULE_EXT.map((e) => posix.join(base, "index" + e)),
];
for (const f of files) {
  if (stem(f) === undefined || f.startsWith("docs/")) continue;
  let text;
  try {
    text = readFileSync(f, "utf8");
  } catch {
    continue;
  }
  for (const m of text.matchAll(IMPORT)) {
    const spec = m[1].split("?")[0];
    const base = posix.normalize(join(dirname(f), spec).split("\\").join("/"));
    // TypeScript lets `./x.js` name `./x.ts`.
    const alt = base.replace(/\.(m|c)?js$/, (_, p) => `.${p ?? ""}ts`);
    const all = [...candidates(base), ...candidates(alt), alt.replace(/\.ts$/, ".tsx")];
    if (all.some((c) => tracked.has(c))) continue;
    const loose = all.map((c) => byLower.get(c.toLowerCase())).find(Boolean);
    if (loose) problems.push(`${f}: import "${m[1]}" resolves to ${loose} only by ignoring case`);
  }
}

if (problems.length > 0) {
  for (const p of problems) console.error(p);
  console.error(
    `\n${String(problems.length)} path problem(s): rename so names differ by more than case.`,
  );
  process.exit(1);
}
console.log(`Paths OK (${String(files.length)} files): no case collisions.`);
