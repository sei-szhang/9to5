import { describe, expect, it } from "vitest";
import { summarizeJunit, summarizeSarif, summarizeSbom } from "../../tools/build-report.mjs";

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
