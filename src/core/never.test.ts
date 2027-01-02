import { describe, expect, it } from "vitest";
import { assertNever } from "./never";

describe("assertNever", () => {
  it("fails on a value the types rule out", () => {
    expect(() => assertNever("odd" as never)).toThrow('Unhandled case: "odd"');
  });
});
