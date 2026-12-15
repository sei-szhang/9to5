/** Importer thresholds (doc 05 §10). `ImportProfile.overrides` may replace any of them. */
export const IMPORTER_CONFIG = {
  maxSidePx: 8000,
  maxMegapixels: 40,
  upscaleBelowWidthPx: 0,
  whiteMinL: 93,
  whiteMaxChroma: 6,
  inkMaxL: 46,
  colorMaxDeltaE: 14,
  grayMaxDeltaE: 6,
  badgeMinDiameterPx: 16,
  badgeMaxDiameterPx: 48,
  badgeMinFillRatio: 0.85,
  badgeRimPx: 6,
  glyphMinScore: 0.55,
  glyphMinMargin: 0.05,
  overlayCloseRadiusPx: 3,
  overlayMinAreaPx: 400,
  restrictedMinStrokePx: 4,
  legendMaxSidePx: 30,
  textMinHeightPx: 5,
  textMaxHeightPx: 20,
  ocrUpscale: 3,
  minInkComponentPx: 12,
  dashMaxLenPx: 10,
  rdpEpsilonPx: 1.5,
  stairMinTreads: 4,
  stairMaxSpacingPx: 12,
  columnMaxSidePx: 14,
  detailMaxThicknessPx: 1.6,
  leafMinPx: 10,
  leafMaxPx: 70,
  leafAttachTolPx: 4,
  minWallLenPx: 6,
  mergeGapPx: 3,
  exteriorMinThicknessPx: 4,
  gapMinPx: 12,
  gapMaxPx: 90,
  openingMaxDoorWidths: 2.5,
  scaleMinSamples: 3,
  leakMinInsideRatio: 0.15,
  minRoomAreaM2: 1.0,
  bookableRoomCoverage: 0.6,
} as const;

/** Importer configuration: every tunable of doc 05 §10. */
export type ImporterConfig = { readonly [K in keyof typeof IMPORTER_CONFIG]: number };

/** Applies profile overrides by name; unknown names and non-numbers are ignored. */
export function importerConfigWith(
  overrides: Readonly<Record<string, number | boolean>> = {},
): ImporterConfig {
  const out: Record<string, number> = { ...IMPORTER_CONFIG };
  for (const [key, value] of Object.entries(overrides)) {
    if (key in IMPORTER_CONFIG && typeof value === "number" && Number.isFinite(value)) {
      out[key] = value;
    }
  }
  return out as ImporterConfig;
}
