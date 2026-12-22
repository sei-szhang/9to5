// Rolls the unit test results, the SBOM and the static analysis results of a main build into
// report.md (also the run summary) and report.html. Usage: node tools/build-report.mjs <dir>,
// where <dir> holds tests/junit.xml, sbom.cdx.json and static-analysis/*.sarif. Exits 1 when
// one of the three is missing, after writing the report.
import { appendFileSync, existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const MAX_ROWS = 50;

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

/** The report as a list of sections, each with a heading, lines of text and an optional table. */
export function buildSections({ tests, sbom, findings }) {
  const missing = ["Not available: see the run's log."];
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
  return [testSection, sbomSection, analysisSection];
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
  const junit = read(join(dir, "tests", "junit.xml"));
  const sbom = read(join(dir, "sbom.cdx.json"));
  const sarifDir = join(dir, "static-analysis");
  const sarif = existsSync(sarifDir)
    ? readdirSync(sarifDir).filter((name) => name.endsWith(".sarif"))
    : [];
  const inputs = {
    tests: junit ? summarizeJunit(junit) : undefined,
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
