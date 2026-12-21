import { describe, expect, it } from "vitest";
import { applyRefresh, missingOnDisk, refreshConflicts } from "./refresh";

const m = (o: Record<string, string>): Map<string, string> => new Map(Object.entries(o));

describe("merging a refresh (SCR-101)", () => {
  const base = m({ a: "1", b: "1", c: "1" });

  it("takes the disk where the editor has no edits, and adds new files", () => {
    const r = applyRefresh(base, base, m({ a: "2", b: "1", c: "1", d: "x" }), "disk");
    expect(Object.fromEntries(r.texts)).toEqual({ a: "2", b: "1", c: "1", d: "x" });
    expect(Object.fromEntries(r.baseline)).toEqual({ a: "2", b: "1", c: "1", d: "x" });
  });

  it("keeps edits the disk did not touch", () => {
    const texts = m({ a: "mine", b: "1", c: "1" });
    expect(refreshConflicts(base, texts, base)).toEqual([]);
    expect(applyRefresh(base, texts, m({ a: "1", b: "2", c: "1" }), "disk").texts.get("a")).toBe(
      "mine",
    );
  });

  it("lists files changed in both places, unless both made the same change", () => {
    const texts = m({ a: "mine", b: "same", c: "1" });
    expect(refreshConflicts(base, texts, m({ a: "theirs", b: "same", c: "1" }))).toEqual(["a"]);
  });

  it("resolves a conflict as asked", () => {
    const texts = m({ a: "mine", b: "1", c: "1" });
    const disk = m({ a: "theirs", b: "1", c: "1" });
    expect(applyRefresh(base, texts, disk, "mine").texts.get("a")).toBe("mine");
    expect(applyRefresh(base, texts, disk, "disk").texts.get("a")).toBe("theirs");
    expect(applyRefresh(base, texts, disk, "mine").baseline.get("a")).toBe("theirs");
  });

  it("keeps a file deleted on disk as an unsaved file", () => {
    const disk = m({ a: "1", b: "1" });
    const r = applyRefresh(base, base, disk, "disk");
    expect(r.texts.get("c")).toBe("1");
    expect(r.baseline.has("c")).toBe(false);
    expect(missingOnDisk(r.texts, disk)).toEqual(["c"]);
  });
});
