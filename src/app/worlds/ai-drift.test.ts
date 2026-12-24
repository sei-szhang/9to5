import { describe, expect, it } from "vitest";
import { validateBlueprintText } from "../../plan";
import { checkDocument } from "../../workweek";
import { buildAiPack, writingOrder, type AiPack } from "./ai-pack";
import { RULES } from "./ai-prompts";
import { FORMATS } from "./formats";
import { currentVersion } from "./versions";

/** Fails when a Create from AI prompt or example falls behind its schema (SCR-380). */
const text = (pack: AiPack, path: string): string =>
  new TextDecoder().decode(pack.entries.find((e) => e.path === path)?.data);
const paths = (pack: AiPack, dir: string): string[] =>
  pack.entries.map((e) => e.path).filter((p) => p.startsWith(dir));
const whole = buildAiPack({ kind: "all" }, new Map())!;

/** The pack of one format's tab, for a file that does not exist yet. */
const packOf = (format: string): AiPack =>
  buildAiPack({ kind: "file", name: "x.json", format }, new Map())!;

/** Every `"quoted"` word of the instructions that no schema of the whole pack knows. */
function unknownWords(instructions: string): string[] {
  const schemas = paths(whole, "schema/")
    .map((p) => text(whole, p))
    .join("\n");
  return [...instructions.matchAll(/"([^"\n]+)"/g)]
    .map((m) => m[1] ?? "")
    .filter((word) => !schemas.includes(word));
}

describe("Create from AI stays in step with the schemas", () => {
  it.each(FORMATS.map((f) => f.format))("%s: current schema and a valid example", (format) => {
    const pack = packOf(format);
    const [schema, ...moreSchemas] = paths(pack, "schema/");
    const [example, ...moreExamples] = paths(pack, "example/");
    expect([moreSchemas, moreExamples]).toEqual([[], []]);
    const version = currentVersion(format);
    expect(schema).toContain(`.v${String(version)}.schema.json`);
    const sample = text(pack, example ?? "");
    const doc = JSON.parse(sample) as unknown;
    if (format === "9to5-blueprint") {
      expect(validateBlueprintText(sample).problems).toEqual([]);
    } else {
      expect(checkDocument(example ?? "", doc, format)).toEqual([]);
    }
    expect(doc).toMatchObject({ format, version });
  });

  it.each([...FORMATS.map((f) => [f.label, packOf(f.format)] as const), ["all", whole] as const])(
    "%s: the prompt names only what the schemas have",
    (_, pack) => {
      expect(unknownWords(pack.instructions)).toEqual([]);
      // Versions, old format ids and file names come from the zip, never from the prompt.
      expect(pack.instructions).not.toMatch(/\bv(ersion )?\d|floorplan|restricted|\.schema\.json/i);
    },
  );

  it("the best practices name only fields the schemas have", () => {
    const guide = text(whole, "BEST-PRACTICES.md");
    const schemas = paths(whole, "schema/").map((p) => text(whole, p));
    const fields = [...guide.matchAll(/`(\w+)`/g)].map((m) => m[1] ?? "");
    expect(fields.length).toBeGreaterThan(5);
    expect(fields.filter((f) => !schemas.some((s) => s.includes(`"${f}"`)))).toEqual([]);
  });

  it("keeps the prompts short", () => {
    for (const f of FORMATS) expect(packOf(f.format).instructions.length).toBeLessThan(2800);
    expect(whole.instructions.length).toBeLessThan(6900);
  });

  it("states the rule on violence and real people in every prompt", () => {
    for (const pack of [whole, ...FORMATS.map((f) => packOf(f.format))]) {
      expect(pack.instructions).toContain("No violence or harm, and no real person");
    }
  });

  it("asks before writing", () => {
    for (const f of FORMATS) {
      expect(packOf(f.format).instructions).toContain("ask me whatever is not already clear");
    }
    expect(whole.instructions).toContain("What experience do I want");
  });

  it("has rules only for formats that exist, and writes each file after what it needs", () => {
    const formats = FORMATS.map((f) => f.format);
    for (const format of Object.keys(RULES)) expect(formats).toContain(format);
    const order = writingOrder();
    // The minigame levels are built into the game, so no AI writes them (SCR-760).
    expect([...order].sort()).toEqual(formats.filter((f) => f !== "9to5-puzzle-bank").sort());
    for (const f of FORMATS) {
      for (const dep of f.depends) {
        expect(order.indexOf(dep)).toBeLessThan(order.indexOf(f.format));
      }
    }
  });
});
