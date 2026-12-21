import { describe, expect, it } from "vitest";
import { newMeta, readMeta } from "./meta";

describe("scenario metadata (SCR-042)", () => {
  it("reads a complete file", () => {
    const r = readMeta(newMeta("Mine", "2026-12-19"));
    expect(r.problems).toEqual([]);
    expect(r.meta).toMatchObject({ name: "Mine", created: "2026-12-19", modified: "2026-12-19" });
  });

  it("treats a missing file as no fields and no problems", () => {
    expect(readMeta(undefined)).toEqual({ meta: {}, problems: [] });
  });

  it("lists what is wrong", () => {
    expect(readMeta([]).problems).toEqual(["The .scnr file must be a JSON object."]);
    const r = readMeta({ format: "9to5-scenario", version: 2, created: "last week", author: 3 });
    expect(r.problems).toEqual([
      '"name" is required.',
      '"author" must be a text value.',
      '"created" must be a date such as 2026-12-19.',
    ]);
    expect(r.meta).toEqual({});
  });
});
