import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { PACKAGE_VERSION, packageSchema } from "./package";

const FILE = new URL("../../docs/workweek/schemas/scenario.v2.schema.json", import.meta.url);

/** The JSON Schema of the `.scnr` file, generated from the zod schema (round 3, 14a). */
function generated(): string {
  const schema = z.toJSONSchema(packageSchema, { io: "input" });
  return `${JSON.stringify(schema, null, 2)}\n`;
}

describe(".scnr JSON Schema", () => {
  it("is up to date with the zod schema (run with UPDATE_SCHEMAS=1 to rewrite it)", () => {
    if (process.env.UPDATE_SCHEMAS === "1") writeFileSync(FILE, generated());
    expect(readFileSync(FILE, "utf8")).toBe(generated());
  });

  it("is named for the package version", () => {
    expect(FILE.pathname.endsWith(`scenario.v${String(PACKAGE_VERSION)}.schema.json`)).toBe(true);
    const doc = JSON.parse(readFileSync(FILE, "utf8")) as {
      properties: { format: { const: string }; version: { const: number } };
    };
    expect(doc.properties.format.const).toBe("9to5-scenario");
    expect(doc.properties.version.const).toBe(PACKAGE_VERSION);
  });
});
