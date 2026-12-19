import { describe, expect, it } from "vitest";
import { caretInfo, findMatch } from "./JsonEditor";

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
});
