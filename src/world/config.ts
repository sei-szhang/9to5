import { WORLD_SCALE_CONFIG } from "../core";

/** World derivation tunables (doc 07 §1–2). All lengths in meters. */
export interface WorldConfig {
  /** Nav grid cell size. */
  readonly navCellM: number;
  /** Walls are rasterized at least this thick. */
  readonly minWallM: number;
  /** Rendered wall thickness cap. */
  readonly maxWallM: number;
  /** Exterior walls render this much thicker than interior ones. */
  readonly exteriorThicknessFactor: number;
  /** Connector interaction radius. */
  readonly connectorRadiusM: number;
  /** Connector arrival points lie at least this far from the badge. */
  readonly arrivalMinM: number;
  /** Agent radius used for the traversable test (player collider, doc 08 §1). */
  readonly agentRadiusM: number;
  /** Bottom of the lintel above doors and openings. */
  readonly lintelBottomM: number;
  /** Height of door leaves. */
  readonly doorLeafHeightM: number;
  /** Door leaf thickness. */
  readonly doorLeafThicknessM: number;
  /** Open angle of door leaves. */
  readonly doorOpenRad: number;
  /** Steps drawn for stair treads. */
  readonly stairSteps: number;
  /** Person width for the world scale targets (doc 07 §1a). */
  readonly personWidthM: number;
  /** Corridors are at least this many person widths in game space. */
  readonly corridorPersonWidths: number;
  /** Doors are at least this many person widths in game space. */
  readonly doorPersonWidths: number;
  /** Largest world scale. */
  readonly maxWorldScale: number;
  /** Sample spacing when measuring corridor widths (plan meters). */
  readonly corridorSampleM: number;
}

/** Defaults from doc 07. */
export const WORLD_CONFIG: WorldConfig = {
  navCellM: 0.15,
  minWallM: 0.12,
  maxWallM: 0.45,
  exteriorThicknessFactor: 1.5,
  connectorRadiusM: 1.2,
  arrivalMinM: 0.8,
  agentRadiusM: 0.28,
  lintelBottomM: 2.1,
  doorLeafHeightM: 2.05,
  doorLeafThicknessM: 0.04,
  doorOpenRad: (80 * Math.PI) / 180,
  stairSteps: 8,
  ...WORLD_SCALE_CONFIG,
  corridorSampleM: 0.05,
};
