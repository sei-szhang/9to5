import { describe, expect, it } from "vitest";
import { bundledFolder, bundledFolders } from "./bundled";
import { peekFormat } from "./formats";
import { schemaDoc } from "./schema-docs";
import { pathLines, validateFile } from "./validate-file";

const preset = (name: string): Record<string, unknown> =>
  structuredClone(
    bundledFolder("preset/full-world-test")?.files.get(name) as Record<string, unknown>,
  );
const text = (doc: unknown): string => JSON.stringify(doc, null, 2);
const problems = (doc: unknown, format?: string): string =>
  validateFile("f.json", text(doc), format).problems.join("\n");

describe("Validate JSON against the schema", () => {
  it("passes every bundled preset file", () => {
    let checked = 0;
    for (const folder of bundledFolders()) {
      for (const [name, doc] of folder.files) {
        const { format } = peekFormat(text(doc));
        if (format === undefined || !schemaDoc(format)) continue;
        expect(validateFile(name, text(doc)).problems, `${folder.id}/${name}`).toEqual([]);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });

  it("says nothing about a character file that still names a face (SCR-1470)", () => {
    const doc = {
      format: "9to5-characters",
      version: 2,
      characters: [{ id: "a", firstName: "Ada", person: { face: "sad" } }],
    };
    expect(validateFile("characters.json", JSON.stringify(doc)).problems).toEqual([]);
  });

  it("says where a problem is and how to fix it", () => {
    const bank = preset("lib/task-bank.json") as { tasks: Record<string, unknown>[] };
    const task = bank.tasks[0]!;
    task.dificulty = task.difficulty;
    delete task.difficulty;
    (task.activity as Record<string, unknown>).type = "talks";
    const out = problems(bank);
    expect(out).toContain('is missing the field "difficulty"');
    expect(out).toContain('Did you mean "difficulty"?');
    expect(out).toContain(`tasks[0] (${String(task.id)}).activity.type (line`);
    expect(out).toContain('must be one of "talk"');
  });

  it("explains an old version and a file of the wrong kind", () => {
    const plan = { ...preset("bp/blueprint.json"), version: 1 };
    const old = problems(plan, "9to5-blueprint");
    expect(old).toContain('set "version" to 2');
    expect(old).not.toContain("version (line");
    expect(problems({ ...plan, format: "9to5-floorplan" }, "9to5-blueprint")).toContain(
      "now called the blueprint",
    );
    expect(problems(preset("lib/task-bank.json"), "9to5-setup")).toContain(
      'this file should be "9to5-setup"',
    );
  });

  it("reports the alternative-field rules", () => {
    const layout = preset("cfg/furnishings.json") as { placements: Record<string, unknown>[] };
    delete layout.placements[0]?.at;
    delete layout.placements[0]?.atPct;
    expect(problems(layout)).toContain('needs "at" or "atPct"');
  });

  it("finds the line of a path", () => {
    const lines = pathLines('{\n "a": [\n  1,\n  {"b:": "x:y"}\n ]\n}');
    expect(lines.get('["a",0]')).toBe(3);
    expect(lines.get('["a",1,"b:"]')).toBe(4);
  });
});
