import { readFileSync, writeFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { IMPORTER_CONFIG, type IconTemplate, type PoiKind } from "../../src/core";
import {
  DEFAULT_PROFILE,
  classifyColors,
  detectBadges,
  encodeGlyph,
  glyphSampler,
  sampleGlyph,
} from "../../src/importer";
import { loadFixtureRaster, testContext } from "../helpers/importer";

/** Badge kinds on the notation sheet, row by row (fixtures/source/notation_sheet.svg). */
const SHEET: readonly (readonly PoiKind[])[] = [
  ["restroom", "restroom", "elevator", "exit", "stairs-up", "stairs-down", "printer"],
  ["recycling", "mail", "water", "appliance", "seating", "food", "security"],
  ["information", "credential", "service", "path", "warning", "bicycle", "workstation"],
];
const ROW_Y = [291, 413, 535];
const COL_X = [100, 300, 500, 700, 900, 1100, 1300];
const FILE = new URL("../../src/importer/default-icons.ts", import.meta.url);

/** Samples every glyph on the notation sheet with the S2 sampler. */
async function sheetTemplates(): Promise<IconTemplate[]> {
  const raster = await loadFixtureRaster("notation_sheet");
  const classes = classifyColors(raster, DEFAULT_PROFILE, IMPORTER_CONFIG);
  const { badges } = detectBadges(classes, [], IMPORTER_CONFIG, testContext());
  const sampler = glyphSampler(classes);
  const out: IconTemplate[] = [];
  SHEET.forEach((row, r) => {
    row.forEach((kind, c) => {
      const at = [COL_X[c] ?? 0, ROW_Y[r] ?? 0];
      const b = badges.find(
        (x) => Math.hypot(x.center[0] - (at[0] ?? 0), x.center[1] - (at[1] ?? 0)) < 12,
      );
      if (!b) throw new Error(`No badge found for ${kind} at ${String(at)}`);
      const bits = encodeGlyph(sampleGlyph(sampler, b.center, b.radius));
      out.push({ kind, size: 24, bits, source: "default" });
    });
  });
  return out;
}

function render(templates: readonly IconTemplate[]): string {
  const rows = templates.map(
    (t) => `  { kind: "${t.kind}", size: 24, bits: "${t.bits}", source: "default" },`,
  );
  return [
    'import type { IconTemplate } from "../core";',
    "",
    "/** Glyph templates sampled from the notation sheet (generated; see test/importer/icons.test.ts). */",
    "export const DEFAULT_ICON_TEMPLATES: IconTemplate[] = [",
    ...rows,
    "];",
    "",
  ].join("\n");
}

describe("default icon templates (doc 05 S2)", () => {
  it("match the glyphs sampled from the notation sheet", async () => {
    const expected = render(await sheetTemplates());
    if (process.env.UPDATE_ICONS === "1") writeFileSync(FILE, expected);
    expect(readFileSync(FILE, "utf8")).toBe(expected);
  });
});
