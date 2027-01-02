// Fails the build when the hosted version would not fit its host (SCR-2550): every file at most
// 25 MiB and at most 20,000 of them (Cloudflare Pages), a small page, and no single-file download.
// Usage: site-check.mjs <folder>
import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const MIB = 1024 * 1024;
const MAX_FILE = 25 * MIB;
const MAX_FILES = 20_000;
/** What a first visit downloads before the menu shows: the page, its script and its styles. */
const MAX_START = 5 * MIB;

const folder = process.argv[2] ?? "dist/web";
const files = readdirSync(folder, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) => join(entry.parentPath, entry.name))
  .map((path) => ({ name: relative(folder, path), size: statSync(path).size }));
const mb = (n) => `${(n / MIB).toFixed(2)} MB`;
const start = files
  .filter((f) => f.name === "index.html" || /^assets.index-[\w-]+\.(js|css)$/.test(f.name))
  .reduce((sum, f) => sum + f.size, 0);
const largest = files.reduce((a, b) => (b.size > a.size ? b : a), { name: "", size: 0 });

const problems = [
  ...files.filter((f) => f.size > MAX_FILE).map((f) => `${f.name} is ${mb(f.size)}, over 25 MB`),
  ...files.filter((f) => f.name === "9to5.html").map(() => "the single file is in the site"),
  ...(files.some((f) => f.name === "index.html") ? [] : ["there is no index.html"]),
  ...(files.length > MAX_FILES ? [`${String(files.length)} files, over ${String(MAX_FILES)}`] : []),
  ...(start > MAX_START ? [`the page's start is ${mb(start)}, over ${mb(MAX_START)}`] : []),
];
console.log(
  `${folder}: ${String(files.length)} files, ${mb(files.reduce((s, f) => s + f.size, 0))}; ` +
    `largest ${largest.name} ${mb(largest.size)}; page, script and styles ${mb(start)}`,
);
for (const problem of problems) console.error(`FAIL ${problem}`);
process.exit(problems.length === 0 ? 0 : 1);
