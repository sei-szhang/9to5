import { readFileSync, writeFileSync } from "node:fs";
import { expect, it } from "vitest";
import { z } from "zod";
import { floorPlanSchema } from "../../src/plan";

const PATH = "docs/floorplan-spec/9to5-floorplan.v1.schema.json";

it("published JSON Schema matches the zod schema (UPDATE_SCHEMA=1 to regenerate)", () => {
  const text = `${JSON.stringify(z.toJSONSchema(floorPlanSchema, { io: "input", unrepresentable: "any" }), null, 2)}\n`;
  if (process.env.UPDATE_SCHEMA) writeFileSync(PATH, text);
  expect(readFileSync(PATH, "utf8")).toBe(text);
});
