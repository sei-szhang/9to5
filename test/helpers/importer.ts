import { readFileSync } from "node:fs";
import sharp from "sharp";
import type { RasterRGBA, StageContext, WarningCode, DebugLayer } from "../../src/importer";

/** Decodes a fixture image (`fixtures/png/<name>.<ext>`) to RGBA. */
export async function loadFixtureRaster(
  name: string,
  ext: "png" | "webp" = "png",
): Promise<RasterRGBA> {
  const file = new URL(`../../fixtures/png/${name}.${ext}`, import.meta.url);
  const { data, info } = await sharp(readFileSync(file))
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8ClampedArray(data) };
}

/** Loads a fixture truth file. */
export function loadTruth(name: string): FixtureTruth {
  const file = new URL(`../../fixtures/truth/${name}.truth.json`, import.meta.url);
  return JSON.parse(readFileSync(file, "utf8")) as FixtureTruth;
}

/** The parts of a truth file the tests read (fixtures/README.md). */
export interface FixtureTruth {
  readonly walls: {
    kind: string;
    a: [number, number];
    b: [number, number];
    strokePx: number;
    source: string;
  }[];
  readonly doors: {
    id: string;
    kind: "single" | "double";
    center: [number, number];
    gap: [[number, number], [number, number]];
    width: number;
    swingDirection: [number, number];
    leaves: { hinge: [number, number]; tip: [number, number]; length: number }[];
    leadsOutside: boolean;
  }[];
  readonly openings: { center: [number, number]; width?: number }[];
  readonly badges: {
    glyph: string;
    center: [number, number];
    diskDiameter: number;
    disk: string;
  }[];
  readonly rooms: {
    label: string;
    labelAt: [number, number];
    bookable: boolean;
    overlay?: string;
    caption?: string;
    restricted: boolean;
  }[];
  readonly bookableAreas: {
    overlay: string;
    bbox: [number, number, number, number];
    caption?: string;
  }[];
  readonly restricted: { bbox: [number, number, number, number] }[];
  readonly legendSwatches: { bbox: [number, number, number, number] }[];
  readonly nonWalls: { kind: string; from: [number, number]; to: [number, number] }[];
  readonly obstacles: { kind: string; bbox: [number, number, number, number] }[];
  readonly connectors: { kind: string; badgeAt: [number, number] }[];
  readonly scale: { pixelsPerFoot: number; singleDoorOpeningPx: number };
}

/** Stage context that records warnings and layers. */
export function testContext(): StageContext & {
  warnings: { code: WarningCode; message: string; at?: readonly [number, number] }[];
  layers: Map<string, DebugLayer>;
} {
  const warnings: { code: WarningCode; message: string; at?: readonly [number, number] }[] = [];
  const layers = new Map<string, DebugLayer>();
  return {
    warnings,
    layers,
    progress: () => undefined,
    warn: (code, message, at) => {
      warnings.push(at ? { code, message, at } : { code, message });
    },
    debugLayer: (name, layer) => {
      layers.set(name, layer);
    },
    signal: new AbortController().signal,
  };
}
