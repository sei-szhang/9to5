import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { z } from "zod";
import { blueprintSchema } from "../../src/plan";

const PATH = "docs/blueprint-spec/9to5-blueprint.v2.schema.json";

it("published JSON Schema matches the zod schema (UPDATE_SCHEMA=1 to regenerate)", () => {
  const text = `${JSON.stringify(z.toJSONSchema(blueprintSchema, { io: "input", unrepresentable: "any" }), null, 2)}\n`;
  if (process.env.UPDATE_SCHEMA) writeFileSync(PATH, text);
  expect(readFileSync(PATH, "utf8")).toBe(text);
});
