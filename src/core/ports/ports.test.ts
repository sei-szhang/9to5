import { describe, expect, it } from "vitest";
import { StorageError } from "../index";

describe("port helpers", () => {
  it("carries a storage error code", () => {
    const e = new StorageError("NOT_FOUND", "gone");
    expect(e).toBeInstanceOf(Error);
    expect([e.code, e.name, e.message]).toEqual(["NOT_FOUND", "StorageError", "gone"]);
  });
});
