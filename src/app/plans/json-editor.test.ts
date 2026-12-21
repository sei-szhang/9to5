import { describe, expect, it } from "vitest";
import { caretInfo, checkJson, findMatch, matchCount } from "./JsonEditor";

describe("JSON editor helpers", () => {
  it("reports caret line, column and line count", () => {
    expect(caretInfo("ab\ncd\nef", 4)).toEqual({ line: 2, col: 2, lines: 3 });
    expect(caretInfo("", 0)).toEqual({ line: 1, col: 1, lines: 1 });
  });

  it("finds matches forward and backward, case-insensitively, wrapping", () => {
    const t = "Foo bar foo baz";
    expect(findMatch(t, "foo", 1)).toBe(8);
    expect(findMatch(t, "foo", 9)).toBe(0);
    expect(findMatch(t, "FOO", 8, true)).toBe(0);
    expect(findMatch(t, "foo", 0, true)).toBe(8);
    expect(findMatch(t, "zzz", 0)).toBe(-1);
  });

  it("checks JSON syntax and names the place of an error", () => {
    expect(checkJson('{"a": [1, 2]}')).toEqual({ ok: true });
    const bad = checkJson('{\n  "a": [1, 2,]\n}');
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.message).toMatch(/line 2/);
  });
});

describe("match counter", () => {
  it("counts matches and names the one at the caret", () => {
    expect(matchCount("aXbxcX", "x", 3)).toEqual({ n: 2, total: 3 });
    expect(matchCount("abc", "z", 0)).toEqual({ n: 0, total: 0 });
  });
});
