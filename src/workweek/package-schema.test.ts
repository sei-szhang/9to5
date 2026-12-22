import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import {
  AVATARS_FORMAT,
  AVATARS_VERSION,
  avatarsSchema,
  PACKAGE_VERSION,
  packageSchema,
  VARIANTS_FORMAT,
  VARIANTS_VERSION,
  variantsMeta,
  variantsSchema,
} from "./package";

const dir = "../../docs/schemas/";
const PACKAGE_FILE = new URL(
  `${dir}scenario.v${String(PACKAGE_VERSION)}.schema.json`,
  import.meta.url,
);
const VARIANTS_FILE = new URL(
  `${dir}variants.v${String(VARIANTS_VERSION)}.schema.json`,
  import.meta.url,
);

const AVATARS_FILE = new URL(
  `${dir}avatars.v${String(AVATARS_VERSION)}.schema.json`,
  import.meta.url,
);

/** The JSON Schema of a file format, generated from its zod schema (round 3, 14a). */
function generated(schema: z.ZodType): string {
  return `${JSON.stringify(z.toJSONSchema(schema, { io: "input" }), null, 2)}\n`;
}

describe("the .scnr, variants and avatars JSON Schemas", () => {
  it("are up to date with the zod schemas (run with UPDATE_SCHEMAS=1 to rewrite them)", () => {
    if (process.env.UPDATE_SCHEMAS === "1") {
      writeFileSync(PACKAGE_FILE, generated(packageSchema));
      writeFileSync(VARIANTS_FILE, generated(variantsSchema.meta(variantsMeta)));
      writeFileSync(AVATARS_FILE, generated(avatarsSchema));
    }
    expect(readFileSync(PACKAGE_FILE, "utf8")).toBe(generated(packageSchema));
    expect(readFileSync(VARIANTS_FILE, "utf8")).toBe(generated(variantsSchema.meta(variantsMeta)));
    expect(readFileSync(AVATARS_FILE, "utf8")).toBe(generated(avatarsSchema));
  });

  it("are named for their versions", () => {
    const read = (url: URL) =>
      JSON.parse(readFileSync(url, "utf8")) as {
        properties: { format: { const: string }; version: { const: number } };
      };
    const pkg = read(PACKAGE_FILE);
    expect(pkg.properties.format.const).toBe("9to5-scenario");
    expect(pkg.properties.version.const).toBe(PACKAGE_VERSION);
    const variants = read(VARIANTS_FILE);
    expect(variants.properties.format.const).toBe(VARIANTS_FORMAT);
    expect(variants.properties.version.const).toBe(VARIANTS_VERSION);
    const avatars = read(AVATARS_FILE);
    expect(avatars.properties.format.const).toBe(AVATARS_FORMAT);
    expect(avatars.properties.version.const).toBe(AVATARS_VERSION);
  });
});
