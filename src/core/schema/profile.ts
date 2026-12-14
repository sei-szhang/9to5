import { z } from "zod";
import { BUILDING_DEFAULTS } from "../config/app-config";
import { POI_KINDS } from "./building";
import { finite, idSchema } from "./primitives";

/** Current `ImportProfile` schema version (doc 03 §4). */
export const PROFILE_SCHEMA_VERSION = 1;

/** Color layers separated by the importer (FR-IMP-02). */
export const LAYER_NAMES = [
  "ink",
  "badgePurple",
  "badgeGreen",
  "overlayGreen",
  "overlayRaspberry",
  "restricted",
  "baseGray",
  "white",
] as const;

/** Name of a color layer. */
export type LayerName = (typeof LAYER_NAMES)[number];

const channel = z.number().int().min(0).max(255);

/** Color samples and tolerance for one layer. */
export const colorRuleSchema = z.strictObject({
  samples: z.array(z.tuple([channel, channel, channel])),
  maxDeltaE: finite.refine((v) => v > 0, { error: "must be > 0" }),
  maxLightness: finite.optional(),
});

/** Template size in pixels; templates are 24 × 24 bit masks (576 bits = 96 base64 characters). */
const ICON_TEMPLATE_BASE64_LENGTH = 96;

/** Icon glyph template (`IconTemplate`). */
export const iconTemplateSchema = z.strictObject({
  kind: z.enum(POI_KINDS),
  size: z.literal(24),
  bits: z
    .string()
    .length(ICON_TEMPLATE_BASE64_LENGTH)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/, { error: "must be base64" }),
  source: z.enum(["default", "user"]),
});

/**
 * Legend colors, icons and tuning for one plan style (`ImportProfile`). `overrides` holds
 * importer thresholds by name; it is narrowed to `ImporterConfig` in M3 (D-023).
 */
export const profileSchema = z.strictObject({
  schemaVersion: z.literal(PROFILE_SCHEMA_VERSION),
  id: idSchema,
  name: z.string().min(1).max(120),
  layers: z.strictObject(
    Object.fromEntries(LAYER_NAMES.map((n) => [n, colorRuleSchema])) as Record<
      LayerName,
      typeof colorRuleSchema
    >,
  ),
  icons: z.array(iconTemplateSchema),
  doorWidthM: finite
    .refine((v) => v > 0, { error: "must be > 0" })
    .default(BUILDING_DEFAULTS.doorWidthM),
  ocr: z.strictObject({
    whitelist: z.string(),
    labelPatterns: z.array(
      z.string().refine(isValidRegex, { error: "invalid regular expression" }),
    ),
  }),
  overrides: z.record(z.string(), z.union([finite, z.boolean()])),
});

/** Reusable import profile. */
export type ImportProfile = z.infer<typeof profileSchema>;
/** Layer color rule. */
export type ColorRule = z.infer<typeof colorRuleSchema>;
/** Icon template. */
export type IconTemplate = z.infer<typeof iconTemplateSchema>;

function isValidRegex(source: string): boolean {
  try {
    new RegExp(source);
    return true;
  } catch {
    return false;
  }
}
