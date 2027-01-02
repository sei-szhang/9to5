import { describe, expect, it } from "vitest";
import {
  summarizeCoverage,
  summarizeJunit,
  summarizeSarif,
  summarizeSbom,
} from "../../tools/build-report.mjs";

describe("build report", () => {
  it("totals a JUnit file and names only the failed cases", () => {
    const xml = [
      '<testsuites tests="3" failures="1">',
      '<testsuite name="a.test.ts" tests="3" failures="1" errors="0" skipped="1" time="1.5">',
      '<testcase classname="a.test.ts" name="passes" time="0.1"/>',
      '<testcase classname="a.test.ts" name="a &gt; b" time="0.1"><failure message="x">at</failure></testcase>',
      '<testcase classname="a.test.ts" name="later" time="0"><skipped/></testcase>',
      "</testsuite>",
      "</testsuites>",
    ].join("\n");
    expect(summarizeJunit(xml)).toMatchObject({
      tests: 3,
      failures: 1,
      skipped: 1,
      files: 1,
      failed: ["a.test.ts: a > b"],
    });
  });

  it("separates runtime packages from development ones", () => {
    const development = [{ name: "cdx:npm:package:development", value: "true" }];
    const components = [
      { name: "three", version: "1.0.0" },
      { name: "vite", version: "2.0.0", properties: development },
    ];
    expect(summarizeSbom({ components })).toEqual({ total: 2, runtime: ["three@1.0.0"] });
  });

  it("takes a finding's level from its rule and lists errors first", () => {
    const rules = [{ id: "js/bad", defaultConfiguration: { level: "error" } }];
    const run = {
      tool: { driver: { name: "CodeQL" }, extensions: [{ rules }] },
      results: [
        { ruleId: "js/minor", level: "note", message: { text: "small" } },
        {
          ruleId: "js/bad",
          message: { text: "big" },
          locations: [
            { physicalLocation: { artifactLocation: { uri: "a.ts" }, region: { startLine: 4 } } },
          ],
        },
      ],
    };
    expect(summarizeSarif([{ runs: [run] }])).toMatchObject([
      { level: "error", where: "a.ts:4" },
      { level: "note", where: "?:?" },
    ]);
  });
});

describe("summarizeCoverage", () => {
  const counts = (covered: number, total: number) => ({
    covered,
    total,
    pct: (100 * covered) / total,
  });
  const file = (covered: number, total: number) => ({
    lines: counts(covered, total),
    statements: counts(covered, total),
    branches: counts(covered, total),
    functions: counts(covered, total),
  });

  it("adds files up by module and lists the least covered", () => {
    const s = summarizeCoverage({
      total: file(60, 100),
      "/home/ci/9to5/src/game/a.ts": file(10, 50),
      "/home/ci/9to5/src/game/b.ts": file(40, 40),
      "/home/ci/9to5/src/core/c.ts": file(10, 10),
    });
    expect(s.total).toEqual(["60.0%", "60.0%", "60.0%", "60.0%"]);
    expect(s.modules.map((m) => m.slice(0, 2))).toEqual([
      ["src/core", "100.0%"],
      ["src/game", "55.6%"],
    ]);
    expect(s.least.map((r) => r[0])).toEqual(["src/game/a.ts", "src/game/b.ts"]);
  });
});
