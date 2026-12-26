import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../src/plan";
import { checkDocument } from "../../src/workweek";

/** Every JSON file the repository ships matches the schema its own `format` names (ID 644). */
const FILES = [
  ...globSync("content/**/*.{json,world}"),
  ...globSync("test/fixtures/worlds/**/*.{json,world}"),
  "docs/blueprint-spec/schema-example.json",
].sort();

describe("shipped JSON files", () => {
  it("are found", () => {
    expect(FILES.length).toBeGreaterThan(100);
  });

  it.each(FILES)("%s matches its schema", (file) => {
    const text = readFileSync(file, "utf8");
    const doc = JSON.parse(text) as { format?: unknown };
    const format = String(doc.format);
    const problems =
      format === "9to5-blueprint"
        ? validateBlueprintText(text).problems.filter((p) => p.severity === "error")
        : checkDocument(file, doc, format);
    expect(problems).toEqual([]);
  });
});
