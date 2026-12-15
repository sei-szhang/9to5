import { describe, expect, it } from "vitest";
import { countScriptSloc, countStyleSloc } from "../../tools/sloc.mjs";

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
