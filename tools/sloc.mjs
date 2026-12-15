// Source lines of code: lines that hold code, not counting blank lines or comments.
// Uses the TypeScript scanner (already a dev dependency), so strings and template literals that
// contain "//" or "/*" are not mistaken for comments. No cloc needed.
//
//   node tools/sloc.mjs            table by area and by src module
//   node tools/sloc.mjs --json     the same numbers as JSON
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT_EXT = [".ts", ".tsx", ".js", ".mjs", ".cjs"];
const STYLE_EXT = [".css"];
const SKIP_DIRS = new Set(["node_modules", "dist", "coverage", "test-output", "vendor", ".git"]);
const IS_TEST = /\.(test|perf\.test|bench)\.tsx?$/;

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

function* walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) yield* walk(join(dir, entry.name));
    } else yield join(dir, entry.name);
  }
}

function classify(rel) {
  const parts = rel.split(sep);
  const isTest = parts[0] === "test" || IS_TEST.test(rel);
  if (parts[0] === "src") return { area: isTest ? "tests" : "app", module: parts[1] };
  if (parts[0] === "test") return { area: "tests", module: undefined };
  if (parts[0] === "tools" || parts[0] === "scripts") return { area: "tools", module: undefined };
  return undefined;
}

function main() {
  const totals = {
    app: { files: 0, sloc: 0 },
    tests: { files: 0, sloc: 0 },
    tools: { files: 0, sloc: 0 },
  };
  const modules = {};
  for (const top of ["src", "test", "tools"]) {
    for (const file of walk(join(ROOT, top))) {
      const rel = relative(ROOT, file);
      const isScript = SCRIPT_EXT.some((e) => rel.endsWith(e));
      const isStyle = STYLE_EXT.some((e) => rel.endsWith(e));
      const where = classify(rel);
      if ((!isScript && !isStyle) || !where) continue;
      const text = readFileSync(file, "utf8");
      const sloc = isScript ? countScriptSloc(text) : countStyleSloc(text);
      totals[where.area].files++;
      totals[where.area].sloc += sloc;
      if (where.module) {
        const m = (modules[where.module] ??= { app: 0, tests: 0 });
        m[where.area] += sloc;
      }
    }
  }
  if (process.argv.includes("--json")) {
    console.log(JSON.stringify({ totals, modules }, null, 2));
    return;
  }
  const pad = (s, n) => String(s).padEnd(n);
  const num = (s, n) => String(s).padStart(n);
  console.log("SLOC: lines of code, excluding blank lines and comments\n");
  console.log(`${pad("Area", 22)}${num("Files", 7)}${num("SLOC", 9)}`);
  const label = { app: "App code (src)", tests: "Tests", tools: "Build and CI tools" };
  for (const [area, t] of Object.entries(totals))
    console.log(`${pad(label[area], 22)}${num(t.files, 7)}${num(t.sloc, 9)}`);
  const all = Object.values(totals).reduce(
    (a, t) => ({ files: a.files + t.files, sloc: a.sloc + t.sloc }),
    { files: 0, sloc: 0 },
  );
  console.log(`${pad("Total", 22)}${num(all.files, 7)}${num(all.sloc, 9)}\n`);
  console.log(`${pad("src module", 22)}${num("App", 7)}${num("Tests", 9)}`);
  for (const [name, m] of Object.entries(modules).sort())
    console.log(`${pad(name, 22)}${num(m.app, 7)}${num(m.tests, 9)}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) main();
