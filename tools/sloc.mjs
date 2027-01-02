// Size of the code: total lines and source lines (SLOC: lines that hold code, not counting blank
// lines or comments), by area, language, folder and file, over every file git tracks. Uses the
// TypeScript scanner (already a dev dependency), so strings and template literals that contain
// "//" or "/*" are not mistaken for comments. No cloc needed.
//
//   node tools/sloc.mjs            areas, languages, folders and the largest files
//   node tools/sloc.mjs --files    the same, with every file
//   node tools/sloc.mjs --json     every number as JSON
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { areaOf } from "./areas.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const LARGEST_SHOWN = 25;
const FOLDER_DEPTH = 3;

/** Tokens after which a "/" starts a regular expression rather than a division. */
const REGEX_CAN_FOLLOW = new Set([
  ts.SyntaxKind.OpenParenToken,
  ts.SyntaxKind.CommaToken,
  ts.SyntaxKind.EqualsToken,
  ts.SyntaxKind.ColonToken,
  ts.SyntaxKind.OpenBracketToken,
  ts.SyntaxKind.ExclamationToken,
  ts.SyntaxKind.AmpersandAmpersandToken,
  ts.SyntaxKind.BarBarToken,
  ts.SyntaxKind.QuestionToken,
  ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.OpenBraceToken,
  ts.SyntaxKind.CloseBraceToken,
  ts.SyntaxKind.SemicolonToken,
  ts.SyntaxKind.ReturnKeyword,
  ts.SyntaxKind.EqualsGreaterThanToken,
  ts.SyntaxKind.EqualsEqualsEqualsToken,
  ts.SyntaxKind.ExclamationEqualsEqualsToken,
]);

/** Counts lines that hold at least one non-comment token of a script file. */
export function countScriptSloc(text) {
  const scanner = ts.createScanner(
    ts.ScriptTarget.Latest,
    false,
    ts.LanguageVariant.Standard,
    text,
  );
  const lineStarts = ts.computeLineStarts(text);
  const lineOf = (pos) => ts.computeLineAndCharacterOfPosition(lineStarts, pos).line;
  const codeLines = new Set();
  let previous = ts.SyntaxKind.Unknown;
  for (let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
    if (
      kind === ts.SyntaxKind.WhitespaceTrivia ||
      kind === ts.SyntaxKind.NewLineTrivia ||
      kind === ts.SyntaxKind.SingleLineCommentTrivia ||
      kind === ts.SyntaxKind.MultiLineCommentTrivia ||
      kind === ts.SyntaxKind.ShebangTrivia
    )
      continue;
    if (
      (kind === ts.SyntaxKind.SlashToken || kind === ts.SyntaxKind.SlashEqualsToken) &&
      (previous === ts.SyntaxKind.Unknown || REGEX_CAN_FOLLOW.has(previous))
    )
      kind = scanner.reScanSlashToken();
    if (kind === ts.SyntaxKind.TemplateHead || kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral)
      kind = scanTemplate(scanner, kind);
    const first = lineOf(scanner.getTokenStart());
    const last = lineOf(Math.max(scanner.getTokenStart(), scanner.getTokenEnd() - 1));
    for (let line = first; line <= last; line++) codeLines.add(line);
    previous = kind;
  }
  return codeLines.size;
}

/** Template literals: the scanner needs a rescan at each "}" that closes a substitution. */
function scanTemplate(scanner, kind) {
  if (kind === ts.SyntaxKind.NoSubstitutionTemplateLiteral) return kind;
  let depth = 0;
  for (;;) {
    const next = scanner.scan();
    if (next === ts.SyntaxKind.EndOfFileToken) return next;
    if (next === ts.SyntaxKind.OpenBraceToken) depth++;
    else if (next === ts.SyntaxKind.CloseBraceToken) {
      if (depth > 0) {
        depth--;
        continue;
      }
      const part = scanner.reScanTemplateToken(false);
      if (part === ts.SyntaxKind.TemplateTail) return part;
    }
  }
}

/** Counts non-blank lines of a style sheet after removing comments. */
export function countStyleSloc(text) {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ""))
    .split("\n")
    .filter((line) => line.trim() !== "").length;
}

const countHashSloc = (text) =>
  text.split("\n").filter((line) => line.trim() !== "" && !line.trim().startsWith("#")).length;

/** Non-blank lines outside `<!-- -->` comments. */
const countMarkupSloc = (text) =>
  text
    .replace(/<!--[\s\S]*?(--!?>|$)/g, (c) => c.replace(/[^\n]/g, ""))
    .split("\n")
    .filter((line) => line.trim() !== "").length;

const countPlainSloc = (text) => text.split("\n").filter((line) => line.trim() !== "").length;

/** Each language's file endings, kind ("code", "data" or "docs") and way of counting. */
const LANGUAGES = [
  ["TypeScript", [".ts", ".mts"], "code", countScriptSloc],
  ["TSX", [".tsx"], "code", countScriptSloc],
  ["JavaScript", [".js", ".mjs", ".cjs"], "code", countScriptSloc],
  ["CSS", [".css"], "code", countStyleSloc],
  ["HTML", [".html"], "code", countMarkupSloc],
  ["Shell", [".sh"], "code", countHashSloc],
  ["YAML", [".yml", ".yaml"], "code", countHashSloc],
  ["Python", [".py"], "code", countHashSloc],
  ["JSON", [".json", ".world"], "data", countPlainSloc],
  ["SVG", [".svg"], "data", countMarkupSloc],
  ["Markdown", [".md"], "docs", countMarkupSloc],
  ["Mermaid", [".mmd"], "docs", countPlainSloc],
];

/** One file's counts; undefined for a file that is not text we count (pictures, sound, models). */
export function measureFile(path, text) {
  const found = LANGUAGES.find(([, endings]) => endings.some((e) => path.endsWith(e)));
  if (!found) return undefined;
  const [language, , kind, count] = found;
  const lines = text === "" ? 0 : text.split("\n").length - (text.endsWith("\n") ? 1 : 0);
  return { path, area: areaOf(path), language, kind, lines, sloc: count(text) };
}

const sum = (rows) =>
  rows.reduce((a, r) => ({ files: a.files + 1, lines: a.lines + r.lines, sloc: a.sloc + r.sloc }), {
    files: 0,
    lines: 0,
    sloc: 0,
  });

/** Rows added up under each name `keysOf` gives them, the largest first. */
function grouped(rows, keysOf) {
  const groups = new Map();
  for (const row of rows)
    for (const key of keysOf(row)) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(row);
    }
  return [...groups]
    .map(([name, list]) => ({ name, ...sum(list) }))
    .sort((a, b) => b.sloc - a.sloc || a.name.localeCompare(b.name));
}

/** Every folder above a file, so a folder's numbers include its subfolders. */
const foldersOf = (path) => {
  const parts = path.split("/").slice(0, -1);
  return parts.length ? parts.map((_, i) => parts.slice(0, i + 1).join("/")) : ["."];
};

/**
 * All the numbers of a list of measured files. Areas, folders and files cover code only; data
 * (JSON, pictures as SVG) and documents appear in the languages, with their kind.
 */
export function summarizeSloc(rows) {
  const code = rows.filter((r) => r.kind === "code");
  return {
    total: sum(code),
    areas: grouped(code, (r) => [r.area]),
    languages: grouped(rows, (r) => [r.language]).map((l) => ({
      ...l,
      kind: rows.find((r) => r.language === l.name).kind,
    })),
    folders: grouped(code, (r) => foldersOf(r.path)).sort((a, b) => a.name.localeCompare(b.name)),
    files: [...code].sort((a, b) => b.sloc - a.sloc || a.path.localeCompare(b.path)),
  };
}

/** The numbers as fixed-width tables. */
export function formatSloc(summary, { allFiles = false } = {}) {
  const table = (title, rows, label) => {
    const width = Math.max(title.length, ...rows.map((r) => label(r).length)) + 2;
    const line = (name, a, b, c) =>
      `${name.padEnd(width)}${String(a).padStart(7)}${String(b).padStart(9)}${String(c).padStart(9)}`;
    return [
      "",
      line(title, "Files", "Lines", "SLOC"),
      ...rows.map((r) => line(label(r), r.files ?? 1, r.lines, r.sloc)),
    ];
  };
  const folders = summary.folders.filter((f) => f.name.split("/").length <= FOLDER_DEPTH);
  const files = allFiles ? summary.files : summary.files.slice(0, LARGEST_SHOWN);
  return [
    "Lines: every line. SLOC: lines of code, excluding blank lines and comments.",
    ...table(
      "Code by area",
      [...summary.areas, { name: "Total", ...summary.total }],
      (r) => r.name,
    ),
    ...table("Language", summary.languages, (r) => `${r.name} (${r.kind})`),
    ...table("Code by folder", folders, (r) => r.name),
    ...table(allFiles ? "Every code file" : "Largest code files", files, (r) => r.path),
  ].join("\n");
}

/** Measures every file git tracks under `root`. */
export function measureRepo(root = ROOT) {
  return execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter(Boolean)
    .flatMap((path) => measureFile(path, readFileSync(join(root, path), "utf8")) ?? []);
}

function main() {
  const summary = summarizeSloc(measureRepo());
  console.log(
    process.argv.includes("--json")
      ? JSON.stringify(summary, null, 2)
      : formatSloc(summary, { allFiles: process.argv.includes("--files") }),
  );
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
