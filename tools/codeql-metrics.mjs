// Every metric CodeQL's JavaScript pack can produce, as CSV files and a summary for the build
// report (point 58). Runs the pack's Metrics queries on a database CodeQL has already built.
//
//   node tools/codeql-metrics.mjs <codeql> <database> <out dir>
//
// Out: files.csv, functions.csv, dependencies.csv and summary.json.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { areaOf } from "./areas.mjs";

const PACK = "codeql/javascript-queries";
const TOP = 25;
/** ESLint's limit (eslint.config.js), to count the functions over it. */
const COMPLEXITY_LIMIT = 15;

/** The per-file queries and the column each fills. */
const FILE_METRICS = {
  FLines: "lines",
  FLinesOfCode: "code",
  FLinesOfComment: "comments",
  FCommentRatio: "commentPercent",
  FNumberOfStatements: "statements",
  FFunctions: "functions",
  FNumberOfTests: "tests",
  FCyclomaticComplexity: "averageComplexity",
  FUseOfES6: "modernFeatures",
  // CodeQL returns no rows for these two today; they fill in if it ever does.
  FLinesOfDuplicatedCode: "duplicatedLines",
  FLinesOfSimilarCode: "similarLines",
};

/** The path inside the repository of a CodeQL location; undefined for files outside it. */
function inRepo(url, root) {
  const prefix = pathToFileURL(root).href.replace(/\/?$/, "/");
  return url.uri.startsWith(prefix) ? decodeURI(url.uri.slice(prefix.length)) : undefined;
}

/** One row per file of the repository, from each file query's `[location, value]` tuples. */
export function fileRows(results, root) {
  const files = new Map();
  for (const [query, column] of Object.entries(FILE_METRICS))
    for (const [entity, value] of results[query] ?? []) {
      const path = inRepo(entity.url, root);
      if (path === undefined) continue;
      if (!files.has(path)) files.set(path, { path, area: areaOf(path) });
      files.get(path)[column] = Math.round(value * 100) / 100;
    }
  return [...files.values()].sort((a, b) => a.path.localeCompare(b.path));
}

/** One row per function, with its cyclomatic complexity and lines of code. */
export function functionRows(results, root) {
  const functions = new Map();
  const add = (tuples, column) => {
    for (const [{ url }, value] of tuples ?? []) {
      const path = inRepo(url, root);
      if (path === undefined) continue;
      const key = `${path}:${url.startLine}:${url.startColumn}:${url.endLine}:${url.endColumn}`;
      if (!functions.has(key))
        functions.set(key, { path, area: areaOf(path), line: url.startLine });
      functions.get(key)[column] = value;
    }
  };
  add(results.FunCyclomaticComplexity, "complexity");
  add(results.FunLinesOfCode, "lines");
  return [...functions.values()].sort((a, b) => a.path.localeCompare(b.path) || a.line - b.line);
}

/** One row per file and package it uses; the entity reads `/file<|>package<|>version`. */
export function dependencyRows(results) {
  return (results.ExternalDependencies ?? [])
    .map(([entity, uses]) => {
      const [path = "", name = "", version = ""] = entity.split("<|>");
      return { path: path.replace(/^\//, ""), name, version, uses };
    })
    .sort((a, b) => a.path.localeCompare(b.path) || a.name.localeCompare(b.name));
}

const add = (rows, column) => rows.reduce((sum, r) => sum + (r[column] ?? 0), 0);

/** The totals of some files and their functions. */
function totals(files, functions) {
  const complexity = add(functions, "complexity");
  return {
    files: files.length,
    lines: add(files, "lines"),
    code: add(files, "code"),
    comments: add(files, "comments"),
    statements: add(files, "statements"),
    functions: functions.length,
    tests: add(files, "tests"),
    complexity,
    averageComplexity: functions.length
      ? Math.round((complexity / functions.length) * 100) / 100
      : 0,
    overLimit: functions.filter((f) => f.complexity > COMPLEXITY_LIMIT).length,
  };
}

/** Totals per group named by `keyOf`, the most complex first. */
function byGroup(files, functions, keyOf) {
  const names = [...new Set(files.map(keyOf))];
  return names
    .map((name) => ({
      name,
      ...totals(
        files.filter((f) => keyOf(f) === name),
        functions.filter((f) => keyOf(f) === name),
      ),
    }))
    .sort((a, b) => b.complexity - a.complexity || a.name.localeCompare(b.name));
}

/** `src/game/session/map.ts` belongs to `src/game`. */
const folderOf = (row) => row.path.split("/").slice(0, -1).slice(0, 2).join("/") || ".";

const top = (rows, column) =>
  [...rows]
    .sort((a, b) => (b[column] ?? 0) - (a[column] ?? 0) || a.path.localeCompare(b.path))
    .slice(0, TOP);

/** Every package with the number of files using it and of uses. */
function packages(rows) {
  const found = new Map();
  for (const r of rows) {
    const key = `${r.name}@${r.version}`;
    const p = found.get(key) ?? { name: r.name, version: r.version, files: 0, uses: 0 };
    p.files += 1;
    p.uses += r.uses;
    found.set(key, p);
  }
  return [...found.values()].sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name));
}

/** What the build report shows. */
export function summarizeMetrics(files, functions, dependencies) {
  return {
    limit: COMPLEXITY_LIMIT,
    total: totals(files, functions),
    areas: byGroup(files, functions, (r) => r.area),
    folders: byGroup(files, functions, folderOf),
    mostComplex: top(functions, "complexity"),
    longest: top(functions, "lines"),
    packages: packages(dependencies),
  };
}

const quote = (value) => {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

export const toCsv = (columns, rows) =>
  `${[columns, ...rows.map((r) => columns.map((c) => r[c]))]
    .map((cells) => cells.map(quote).join(","))
    .join("\n")}\n`;

/** Runs the Metrics queries and returns each one's tuples by query name. */
function runQueries(codeql, database) {
  const run = (args) =>
    execFileSync(codeql, args, { encoding: "utf8", maxBuffer: 512 * 1024 * 1024 });
  run(["database", "run-queries", database, `${PACK}:Metrics`]);
  const dir = join(database, "results", PACK, "Metrics");
  const names = [...Object.keys(FILE_METRICS), "FunCyclomaticComplexity", "FunLinesOfCode"];
  const paths = Object.fromEntries(names.map((n) => [n, join(dir, `${n}.bqrs`)]));
  paths.ExternalDependencies = join(dir, "Dependencies", "ExternalDependencies.bqrs");
  return Object.fromEntries(
    Object.entries(paths)
      .filter(([, path]) => existsSync(path))
      .map(([name, path]) => {
        const json = run(["bqrs", "decode", "--format=json", "--entities=url", path]);
        return [name, JSON.parse(json)["#select"].tuples];
      }),
  );
}

function main([codeql, database, out]) {
  if (!out) throw new Error("usage: node tools/codeql-metrics.mjs <codeql> <database> <out dir>");
  const root = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
  const results = runQueries(codeql, database);
  const files = fileRows(results, root);
  const functions = functionRows(results, root);
  const dependencies = dependencyRows(results);
  if (!files.length || !functions.length) throw new Error("CodeQL returned no metrics.");
  mkdirSync(out, { recursive: true });
  const write = (name, text) => writeFileSync(join(out, name), text);
  const columns = ["path", "area", ...Object.values(FILE_METRICS)];
  write("files.csv", toCsv(columns, files));
  write("functions.csv", toCsv(["path", "area", "line", "complexity", "lines"], functions));
  write("dependencies.csv", toCsv(["path", "name", "version", "uses"], dependencies));
  write("summary.json", JSON.stringify(summarizeMetrics(files, functions, dependencies), null, 2));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href)
  main(process.argv.slice(2));
