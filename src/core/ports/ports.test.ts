import { describe, expect, it } from "vitest";
import { StorageError, formatLogArgs, jsonEqual } from "../index";

describe("port helpers", () => {
  it("formats console.log arguments like the reference validator (doc 13 §9)", () => {
    expect(formatLogArgs(["a", 1, null, [1, "b"], { c: true }])).toBe(
      'a 1 null [1,"b"] {"c":true}',
    );
  });

  it("compares test results by deep JSON equality", () => {
    expect(jsonEqual([1, { a: 2 }], [1, { a: 2 }])).toBe(true);
    expect(jsonEqual({ a: 1, b: 2 }, { b: 2, a: 1 })).toBe(false);
    expect(jsonEqual(undefined, undefined)).toBe(true);
  });

  it("carries a storage error code", () => {
    const e = new StorageError("NOT_FOUND", "gone");
    expect(e).toBeInstanceOf(Error);
    expect([e.code, e.name, e.message]).toEqual(["NOT_FOUND", "StorageError", "gone"]);
  });
});
