import { describe, expect, it } from "vitest";
import {
  countScriptSloc,
  countStyleSloc,
  formatSloc,
  measureFile,
  summarizeSloc,
} from "../../tools/sloc.mjs";

describe("SLOC counter", () => {
  it("skips blank lines and line, block and doc comments", () => {
    const text = [
      "// header",
      "",
      "/**",
      " * Doc comment.",
      " */",
      "export const a = 1; // trailing comment still counts the line",
      "   ",
      "/* one */ /* two */",
      "function f() {",
      "  return a;",
      "}",
    ].join("\n");
    expect(countScriptSloc(text)).toBe(4);
  });

  it("does not treat comment markers inside strings, templates or regexes as comments", () => {
    const text = [
      'const url = "http://example";',
      "const t = `line one",
      "// still inside the template ${url}",
      "*/ also inside`;",
      "const re = /\\/\\*/g;",
      "const after = 2;",
    ].join("\n");
    expect(countScriptSloc(text)).toBe(6);
  });

  it("counts division as code, not as the start of a regex", () => {
    expect(countScriptSloc("const x = 4 / 2; // half\nconst y = x / 1;")).toBe(2);
  });

  it("counts CSS without comments and blank lines", () => {
    expect(countStyleSloc("/* a\n b */\n.x {\n\n  color: red; /* c */\n}\n")).toBe(3);
  });
});

describe("summarizeSloc", () => {
  const rows = [
    measureFile("src/a/b/one.ts", "// note\nexport const x = 1;\n\n"),
    measureFile("src/a/one.test.ts", "const y = 2;\n"),
    measureFile("docs/readme.md", "# Title\n<!-- hidden -->\nText\n"),
    measureFile("scripts/run.sh", "#!/bin/sh\necho hi"),
  ].map((r) => r!);

  it("counts code by area and folder, and every language", () => {
    const s = summarizeSloc(rows);
    expect(s.total).toEqual({ files: 3, lines: 6, sloc: 3 });
    expect(s.areas.map((a) => a.name).sort()).toEqual(["app", "tests", "tools"]);
    expect(s.folders.find((f) => f.name === "src/a")).toMatchObject({ files: 2, sloc: 2 });
    expect(s.languages.find((l) => l.name === "Markdown")).toMatchObject({ kind: "docs", sloc: 2 });
    expect(formatSloc(s, { allFiles: true })).toContain("src/a/b/one.ts");
  });

  it("leaves pictures and other binary files out", () => {
    expect(measureFile("docs/a.png", "")).toBeUndefined();
  });
});
