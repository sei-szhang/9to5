// Rolls the unit test results, coverage, code size, CodeQL metrics, the SBOM and the static
// analysis results of a main build into report.md (also the run summary) and report.html.
// Usage: node tools/build-report.mjs <dir>, where <dir> holds tests/junit.xml,
// tests/coverage/coverage-summary.json, tests/test-output/sloc.json, metrics/summary.json,
// sbom.cdx.json and static-analysis/*.sarif. Exits 1 when one of them is missing, after writing
// the report.
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_ROWS = 50;
/** Files smaller than this are left out of the "least covered" list. */
const SMALL_FILE_LINES = 30;
const LEAST_COVERED = 20;

const unescapeXml = (text) =>
  text
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, "&");

const attribute = (tag, name) =>
  unescapeXml(new RegExp(`\\s${name}="([^"]*)"`).exec(tag)?.[1] ?? "");

/** Totals and failed test cases of a JUnit XML file as Vitest writes it. */
export function summarizeJunit(xml) {
  const totals = { tests: 0, failures: 0, errors: 0, skipped: 0, seconds: 0, files: 0 };
  for (const [tag] of xml.matchAll(/<testsuite\s[^>]*>/g)) {
    totals.files += 1;
    for (const key of ["tests", "failures", "errors", "skipped"])
      totals[key] += Number(attribute(tag, key));
    totals.seconds += Number(attribute(tag, "time"));
  }
  const failed = [];
  // A passed case may be self-closing; the lookbehind keeps it from swallowing the next one.
  for (const [, tag, body] of xml.matchAll(/(<testcase\s[^>]*)(?<!\/)>([\s\S]*?)<\/testcase>/g)) {
    if (/<(failure|error)[\s>]/.test(body))
      failed.push(`${attribute(tag, "classname")}: ${attribute(tag, "name")}`);
  }
  return { ...totals, failed };
}

/** Component counts of a CycloneDX document; `runtime` leaves out development dependencies. */
export function summarizeSbom(sbom) {
  const isDevelopment = (component) =>
    (component.properties ?? []).some((p) => p.name === "cdx:npm:package:development");
  const runtime = (sbom.components ?? [])
    .filter((component) => !isDevelopment(component))
    .map((component) => `${component.name}@${component.version}`)
    .sort();
  return { total: (sbom.components ?? []).length, runtime };
}

/** Findings of SARIF documents, most severe first. */
export function summarizeSarif(documents) {
  const order = ["error", "warning", "note", "none"];
  const findings = [];
  for (const run of documents.flatMap((document) => document.runs ?? [])) {
    const tools = [run.tool?.driver, ...(run.tool?.extensions ?? [])];
    const levels = new Map(
      tools
        .flatMap((tool) => tool?.rules ?? [])
        .map((rule) => [rule.id, rule.defaultConfiguration?.level]),
    );
    for (const result of run.results ?? []) {
      const ruleId = result.ruleId ?? result.rule?.id ?? "unknown";
      const place = result.locations?.[0]?.physicalLocation;
      findings.push({
        level: result.level ?? levels.get(ruleId) ?? "warning",
        ruleId,
        where: `${place?.artifactLocation?.uri ?? "?"}:${place?.region?.startLine ?? "?"}`,
        message: result.message?.text ?? "",
      });
    }
  }
  return findings.sort((a, b) => order.indexOf(a.level) - order.indexOf(b.level));
}

const COVERAGE_KINDS = ["lines", "statements", "branches", "functions"];

const percent = (covered, total) => (total ? `${((100 * covered) / total).toFixed(1)}%` : "-");

/**
 * Totals, per-module and least covered files of Vitest's coverage-summary.json, whose keys are
 * "total" and each file's path.
 */
export function summarizeCoverage(summary) {
  const files = Object.entries(summary)
    .filter(([path]) => path !== "total")
    .map(([path, data]) => ({
      path: path.replace(/\\/g, "/").replace(/^.*?\/src\//, "src/"),
      data,
    }));
  const modules = new Map();
  for (const { path, data } of files) {
    const name = path.split("/").slice(0, 2).join("/");
    const sums = modules.get(name) ?? COVERAGE_KINDS.map(() => [0, 0]);
    COVERAGE_KINDS.forEach((kind, i) => {
      sums[i][0] += data[kind].covered;
      sums[i][1] += data[kind].total;
    });
    modules.set(name, sums);
  }
  return {
    total: COVERAGE_KINDS.map((kind) =>
      percent(summary.total[kind].covered, summary.total[kind].total),
    ),
    modules: [...modules]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([name, sums]) => [name, ...sums.map(([c, t]) => percent(c, t))]),
    least: files
      .filter((f) => f.data.lines.total >= SMALL_FILE_LINES)
      .sort(
        (a, b) => a.data.lines.pct - b.data.lines.pct || b.data.lines.total - a.data.lines.total,
      )
      .slice(0, LEAST_COVERED)
      .map((f) => [f.path, percent(f.data.lines.covered, f.data.lines.total), f.data.lines.total]),
  };
}

const missing = ["Not available: see the run's log."];

function coverageSections(coverage) {
  if (!coverage) return [{ title: "Coverage", lines: missing }];
  const [lines, statements, branches, functions] = coverage.total;
  const head = ["Module", "Lines", "Statements", "Branches", "Functions"];
  return [
    {
      title: "Coverage",
      lines: [
        `Lines ${lines}, statements ${statements}, branches ${branches}, functions ${functions}.`,
        "Every file: tests/coverage/index.html.",
      ],
      table: { head, rows: coverage.modules },
    },
    {
      title: "Least covered files",
      lines: [`Files of ${SMALL_FILE_LINES} lines or more.`],
      table: { head: ["File", "Lines covered", "Lines"], rows: coverage.least },
    },
  ];
}

function sizeSections(size) {
  if (!size) return [{ title: "Size", lines: missing }];
  const counts = (rows, name) => rows.map((r) => [name(r), r.files ?? 1, r.lines, r.sloc]);
  const head = (first) => [first, "Files", "Lines", "SLOC"];
  const total = size.total;
  return [
    {
      title: "Size",
      lines: [
        `Code: ${total.files} files, ${total.lines} lines, ${total.sloc} SLOC.`,
        "SLOC leaves out blank lines and comments. Every folder and file: tests/test-output/.",
      ],
      table: { head: head("Area"), rows: counts(size.areas, (r) => r.name) },
    },
    {
      title: "Size by language",
      lines: [],
      table: {
        head: head("Language"),
        rows: counts(size.languages, (r) => `${r.name} (${r.kind})`),
      },
    },
    {
      title: "Size by folder",
      lines: [],
      table: {
        head: head("Folder"),
        rows: counts(
          size.folders.filter((f) => f.name.split("/").length <= 2),
          (r) => r.name,
        ),
      },
    },
    {
      title: "Largest files",
      lines: [],
      table: { head: head("File"), rows: counts(size.files.slice(0, MAX_ROWS), (r) => r.path) },
    },
  ];
}

function metricSections(metrics) {
  if (!metrics) return [{ title: "Code metrics (CodeQL)", lines: missing }];
  const t = metrics.total;
  const head = (first) => [
    first,
    "Functions",
    "Complexity",
    "Average",
    `Over ${metrics.limit}`,
    "Statements",
    "Comment lines",
    "Tests",
  ];
  const row = (r) => [
    r.name,
    r.functions,
    r.complexity,
    r.averageComplexity,
    r.overLimit,
    r.statements,
    r.comments,
    r.tests,
  ];
  const ranked = (title, rows) => ({
    title,
    lines: [],
    table: {
      head: ["File", "Line", "Complexity", "Lines of code"],
      rows: rows.map((f) => [f.path, f.line, f.complexity, f.lines]),
    },
  });
  return [
    {
      title: "Code metrics (CodeQL)",
      lines: [
        `${t.functions} functions with a total cyclomatic complexity of ${t.complexity}, ` +
          `${t.averageComplexity} on average; ${t.overLimit} are over ${metrics.limit}.`,
        `${t.statements} statements, ${t.comments} comment lines, ${t.tests} tests.`,
        "CodeQL also counts every step that can fail inside a try, so it reads higher than ESLint.",
        "Every file, function and dependency: metrics/*.csv.",
      ],
      table: { head: head("Area"), rows: metrics.areas.map(row) },
    },
    {
      title: "Complexity by folder",
      lines: [],
      table: { head: head("Folder"), rows: metrics.folders.map(row) },
    },
    ranked("Most complex functions", metrics.mostComplex),
    ranked("Longest functions", metrics.longest),
    {
      title: "Dependencies used by the code",
      lines: [],
      table: {
        head: ["Package", "Version", "Files", "Uses"],
        rows: metrics.packages.map((p) => [p.name, p.version, p.files, p.uses]),
      },
    },
  ];
}

/** The report as a list of sections, each with a heading, lines of text and an optional table. */
export function buildSections({ tests, coverage, size, metrics, sbom, findings }) {
  const testSection = {
    title: "Unit tests",
    lines: tests
      ? [
          `${tests.tests} tests in ${tests.files} files: ${tests.failures + tests.errors} failed, ` +
            `${tests.skipped} skipped, ${Math.round(tests.seconds)} s of test time.`,
          "Full results: tests/junit.xml. Coverage: tests/coverage/index.html.",
        ]
      : missing,
    table: tests?.failed.length
      ? { head: ["Failed test"], rows: tests.failed.map((name) => [name]) }
      : undefined,
  };
  const sbomSection = {
    title: "SBOM",
    lines: sbom
      ? [
          `${sbom.total} npm packages, ${sbom.runtime.length} of them shipped in the app.`,
          "Full list (CycloneDX): sbom.cdx.json.",
        ]
      : missing,
    table: sbom ? { head: ["Runtime package"], rows: sbom.runtime.map((p) => [p]) } : undefined,
  };
  const analysisSection = {
    title: "Static analysis (CodeQL)",
    lines: findings
      ? [`${findings.length} findings. Full results (SARIF): static-analysis/.`]
      : missing,
    table: findings?.length
      ? {
          head: ["Level", "Rule", "Where", "Message"],
          rows: findings.map((f) => [f.level, f.ruleId, f.where, f.message]),
        }
      : undefined,
  };
  return [
    testSection,
    ...coverageSections(coverage),
    ...sizeSections(size),
    ...metricSections(metrics),
    sbomSection,
    analysisSection,
  ];
}

const escapeHtml = (text) =>
  String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const cell = (text) => escapeHtml(text).replace(/[\\|]/g, "\\$&").replace(/\s+/g, " ");

const more = (rows) =>
  rows.length > MAX_ROWS ? [`${rows.length - MAX_ROWS} more rows are not shown.`] : [];

/** The report as Markdown. */
export function toMarkdown(title, sections) {
  const out = [`# ${title}`];
  for (const { title: heading, lines, table } of sections) {
    out.push("", `## ${heading}`, "", ...lines);
    if (!table) continue;
    out.push("", `| ${table.head.join(" | ")} |`, `|${" --- |".repeat(table.head.length)}`);
    for (const row of table.rows.slice(0, MAX_ROWS)) out.push(`| ${row.map(cell).join(" | ")} |`);
    out.push("", ...more(table.rows));
  }
  return `${out.join("\n")}\n`;
}

/** The report as a standalone HTML page. */
export function toHtml(title, sections) {
  const row = (tag, cells) =>
    `<tr>${cells.map((c) => `<${tag}>${escapeHtml(c)}</${tag}>`).join("")}</tr>`;
  const body = sections.map(({ title: heading, lines, table }) =>
    [
      `<h2>${escapeHtml(heading)}</h2>`,
      ...lines.map((line) => `<p>${escapeHtml(line)}</p>`),
      ...(table
        ? [
            "<table>",
            row("th", table.head),
            ...table.rows.slice(0, MAX_ROWS).map((r) => row("td", r)),
            "</table>",
            ...more(table.rows).map((line) => `<p>${line}</p>`),
          ]
        : []),
    ].join("\n"),
  );
  return [
    "<!doctype html>",
    `<meta charset="utf-8"><title>${escapeHtml(title)}</title>`,
    "<style>body{font-family:sans-serif;margin:2em}td,th{border:1px solid #ccc;padding:4px 8px;" +
      "text-align:left}table{border-collapse:collapse}</style>",
    `<h1>${escapeHtml(title)}</h1>`,
    ...body,
    "",
  ].join("\n");
}

function main(dir) {
  const read = (file) => (existsSync(file) ? readFileSync(file, "utf8") : undefined);
  const json = (...path) => {
    const text = read(join(dir, ...path));
    return text ? JSON.parse(text) : undefined;
  };
  const junit = read(join(dir, "tests", "junit.xml"));
  const coverage = json("tests", "coverage", "coverage-summary.json");
  const sbom = read(join(dir, "sbom.cdx.json"));
  const sarifDir = join(dir, "static-analysis");
  const sarif = existsSync(sarifDir)
    ? readdirSync(sarifDir).filter((name) => name.endsWith(".sarif"))
    : [];
  const inputs = {
    tests: junit ? summarizeJunit(junit) : undefined,
    coverage: coverage ? summarizeCoverage(coverage) : undefined,
    size: json("tests", "test-output", "sloc.json"),
    metrics: json("metrics", "summary.json"),
    sbom: sbom ? summarizeSbom(JSON.parse(sbom)) : undefined,
    findings: sarif.length
      ? summarizeSarif(sarif.map((name) => JSON.parse(read(join(sarifDir, name)))))
      : undefined,
  };
  const title = `9to5 build report, commit ${(process.env.GITHUB_SHA ?? "local").slice(0, 10)}`;
  const sections = buildSections(inputs);
  const markdown = toMarkdown(title, sections);
  writeFileSync(join(dir, "report.md"), markdown);
  writeFileSync(join(dir, "report.html"), toHtml(title, sections));
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
  const absent = Object.keys(inputs).filter((key) => !inputs[key]);
  if (absent.length) {
    console.error(`Build report is missing: ${absent.join(", ")}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv[2] ?? "build-report");
}
