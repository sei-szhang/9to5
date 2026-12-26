import { describe, expect, it } from "vitest";
import { domainError, err, ok } from "./result";

describe("Result (doc 02 §8)", () => {
  it("wraps values and errors", () => {
    expect(ok(3)).toEqual({ ok: true, value: 3 });
    expect(err(domainError("E", "bad"))).toEqual({
      ok: false,
      error: { code: "E", message: "bad" },
    });
  });
});
