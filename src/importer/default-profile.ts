import { BUILDING_DEFAULTS, IMPORTER_CONFIG, type ImportProfile } from "../core";
import { DEFAULT_ICON_TEMPLATES } from "./default-icons";
import { hexToRgb } from "./lib/color";

const rule = (hex: readonly string[], maxDeltaE: number) => ({
  samples: hex.map(hexToRgb),
  maxDeltaE,
});

/** Built-in profile for Zoom Workplace–style plans (doc 04, doc 05 S1). */
export const DEFAULT_PROFILE: ImportProfile = {
  schemaVersion: 1,
  id: "profile-default",
  name: "Zoom Workplace style (default)",
  layers: {
    ink: {
      samples: [[0, 0, 0]],
      maxDeltaE: IMPORTER_CONFIG.colorMaxDeltaE,
      maxLightness: IMPORTER_CONFIG.inkMaxL,
    },
    badgePurple: rule(["#A375CB", "#9869C2"], IMPORTER_CONFIG.colorMaxDeltaE),
    badgeGreen: rule(["#599A69", "#3D864E"], IMPORTER_CONFIG.colorMaxDeltaE),
    overlayGreen: rule(["#599B67", "#4E8F5D"], IMPORTER_CONFIG.colorMaxDeltaE),
    overlayRaspberry: rule(["#DC3363", "#CC043C"], IMPORTER_CONFIG.colorMaxDeltaE),
    restricted: rule(["#DF0029"], IMPORTER_CONFIG.colorMaxDeltaE),
    baseGray: rule(["#C4C6C8"], IMPORTER_CONFIG.grayMaxDeltaE),
    white: rule(["#FFFFFF"], IMPORTER_CONFIG.whiteMaxChroma),
  },
  icons: DEFAULT_ICON_TEMPLATES,
  doorWidthM: BUILDING_DEFAULTS.doorWidthM,
  ocr: {
    whitelist: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-()…. ·&/",
    labelPatterns: ["^\\d{3,4}[A-Z]?$", "^[A-Z]\\d{3}[A-Z]?$", "^[A-Z]{1,3}[- ]?\\d{1,4}[A-Z]?$"],
  },
  overrides: {},
};
