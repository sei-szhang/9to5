import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  CHARACTERS_FORMAT,
  CHARACTERS_VERSION,
  charactersMeta,
  charactersSchema,
  PACKAGE_VERSION,
  packageSchema,
  SCENARIOS_FORMAT,
  SCENARIOS_VERSION,
  scenariosMeta,
  scenariosSchema,
} from "./package";

const dir = "../../docs/schemas/";
const PACKAGE_FILE = new URL(
  `${dir}world.v${String(PACKAGE_VERSION)}.schema.json`,
  import.meta.url,
);
const SCENARIOS_FILE = new URL(
  `${dir}scenarios.v${String(SCENARIOS_VERSION)}.schema.json`,
  import.meta.url,
);

const CHARACTERS_FILE = new URL(
  `${dir}characters.v${String(CHARACTERS_VERSION)}.schema.json`,
  import.meta.url,
);

/** The JSON Schema of a file format, generated from its zod schema (round 3, 14a). */
function generated(schema: z.ZodType): string {
  return `${JSON.stringify(z.toJSONSchema(schema, { io: "input" }), null, 2)}\n`;
}

describe("the .world, scenarios and characters JSON Schemas", () => {
  it("are up to date with the zod schemas (run with UPDATE_SCHEMAS=1 to rewrite them)", () => {
    if (process.env.UPDATE_SCHEMAS === "1") {
      writeFileSync(PACKAGE_FILE, generated(packageSchema));
      writeFileSync(SCENARIOS_FILE, generated(scenariosSchema.meta(scenariosMeta)));
      writeFileSync(CHARACTERS_FILE, generated(charactersSchema.meta(charactersMeta)));
    }
    expect(readFileSync(PACKAGE_FILE, "utf8")).toBe(generated(packageSchema));
    expect(readFileSync(SCENARIOS_FILE, "utf8")).toBe(
      generated(scenariosSchema.meta(scenariosMeta)),
    );
    expect(readFileSync(CHARACTERS_FILE, "utf8")).toBe(
      generated(charactersSchema.meta(charactersMeta)),
    );
  });

  it("are named for their versions", () => {
    const read = (url: URL) =>
      JSON.parse(readFileSync(url, "utf8")) as {
        properties: { format: { const: string }; version: { const: number } };
      };
    const pkg = read(PACKAGE_FILE);
    expect(pkg.properties.format.const).toBe("9to5-world");
    expect(pkg.properties.version.const).toBe(PACKAGE_VERSION);
    const scenarios = read(SCENARIOS_FILE);
    expect(scenarios.properties.format.const).toBe(SCENARIOS_FORMAT);
    expect(scenarios.properties.version.const).toBe(SCENARIOS_VERSION);
    const characters = read(CHARACTERS_FILE);
    expect(characters.properties.format.const).toBe(CHARACTERS_FORMAT);
    expect(characters.properties.version.const).toBe(CHARACTERS_VERSION);
  });
});
