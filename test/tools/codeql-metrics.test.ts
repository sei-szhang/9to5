import { describe, expect, it } from "vitest";
import {
  dependencyRows,
  fileRows,
  functionRows,
  summarizeMetrics,
  toCsv,
} from "../../tools/codeql-metrics.mjs";

const at = (file: string, line = 0) => ({
  url: {
    uri: `file:///repo/${file}`,
    startLine: line,
    startColumn: 1,
    endLine: line,
    endColumn: 9,
  },
});
const outside = { url: { ...at("x").url, uri: "file:///codeql/externs/es3.js" } };

const results = {
  FLines: [
    [at("src/game/a.ts"), 30],
    [outside, 900],
  ],
  FLinesOfCode: [[at("src/game/a.ts"), 20]],
  FunCyclomaticComplexity: [
    [at("src/game/a.ts", 3), 18],
    [at("src/game/a.ts", 9), 2],
    [outside, 50],
  ],
  FunLinesOfCode: [[at("src/game/a.ts", 3), 12]],
  ExternalDependencies: [["/src/game/a.ts<|>three<|>1.0.0", 4]],
};

describe("CodeQL metrics", () => {
  it("keeps the repository's files and adds them up by folder", () => {
    const files = fileRows(results, "/repo");
    const functions = functionRows(results, "/repo");
    expect(files).toEqual([{ path: "src/game/a.ts", area: "app", lines: 30, code: 20 }]);
    expect(functions).toHaveLength(2);
    const s = summarizeMetrics(files, functions, dependencyRows(results));
    expect(s.total).toMatchObject({ lines: 30, functions: 2, complexity: 20, overLimit: 1 });
    expect(s.total.averageComplexity).toBe(10);
    expect(s.folders.map((f) => f.name)).toEqual(["src/game"]);
    expect(s.mostComplex[0]).toMatchObject({ line: 3, complexity: 18, lines: 12 });
    expect(s.packages).toEqual([{ name: "three", version: "1.0.0", files: 1, uses: 4 }]);
  });

  it("quotes CSV cells that need it", () => {
    expect(toCsv(["a", "b"], [{ a: 'say "hi", ok' }])).toBe('a,b\n"say ""hi"", ok",\n');
  });
});
