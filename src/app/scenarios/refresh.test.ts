import { describe, expect, it } from "vitest";
import { summarizeScenario } from "./analyze";
import { textsOfFolder } from "./store";
import { folderOfTree } from "./user-folder";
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

describe("a file with a syntax error on disk (SCR-131)", () => {
  const good = '{"format":"9to5-gameplay-rules"}';
  const bad = '{"format": "9to5-gameplay-rules",\n  "clock": }';
  const folder = folderOfTree("user/x", {
    texts: new Map([
      ["cfg/ok.json", good],
      ["cfg/gameplay-rules.json", bad],
    ]),
    binaries: new Map(),
    bytes: 0,
  });

  it("loads as raw text, not as a deleted file", () => {
    expect(folder.files.has("cfg/gameplay-rules.json")).toBe(false);
    expect(textsOfFolder(folder).get("cfg/gameplay-rules.json")).toBe(bad);
    const disk = textsOfFolder(folder);
    const editor = m({ "cfg/ok.json": good });
    expect(missingOnDisk(applyRefresh(editor, editor, disk, "disk").texts, disk)).toEqual([]);
    expect(applyRefresh(editor, editor, disk, "disk").texts.get("cfg/gameplay-rules.json")).toBe(
      bad,
    );
  });

  it("is listed and flagged in the problem list", () => {
    const row = summarizeScenario({
      id: "user/x",
      source: "user",
      files: folder.files,
      raw: folder.raw ?? new Map(),
    });
    expect(row.files).toContain("cfg/gameplay-rules.json");
    expect(row.metaProblems.join("\n")).toMatch(
      /cfg\/gameplay-rules\.json is not valid JSON: Unexpected token/,
    );
  });
});
