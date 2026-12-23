/** Application-level tunables (doc 02 §8). Other modules add their own sections. */
export const APP_CONFIG = {
  /** Entries kept in the in-memory log ring buffer. */
  logRingSize: 500,
  /** How long a non-error toast stays visible. */
  toastMs: 5_000,
  /** How long an error toast stays visible. */
  errorToastMs: 10_000,
  /** IndexedDB database name and version for app data. */
  dbName: "nine-to-five",
  dbVersion: 2,
} as const;

/** Defaults and limits for the optional LLM endpoint (FR-PLT-02). */
export const LLM_CONFIG = {
  defaultTimeoutMs: 30_000,
  minTimeoutMs: 1_000,
  maxTimeoutMs: 300_000,
  /** Prompt used by "test connection" when the endpoint has no model list. */
  probePrompt: "Reply with the single word: ready",
  probeMaxTokens: 8,
} as const;

/** Parameters of the frame-rate spike (doc 01 §8). */
export const SPIKE_CONFIG = {
  /** SP-4: instanced boxes drawn and the frame-rate pass mark. */
  sp4BoxCount: 10_000,
  sp4TargetFps: 50,
  sp4WarmupMs: 1_000,
  sp4MeasureMs: 5_000,
} as const;

/** Pathfinding defaults (doc 08 §5). */
export const PATH_CONFIG = {
  /** A* node expansion limit. */
  astarMaxNodes: 250_000,
  /** Radius for moving a blocked click target to the nearest walkable cell. */
  targetAdjustRadiusM: 2,
} as const;

/** Building defaults (doc 03 §3). */
export const BUILDING_DEFAULTS = {
  /** 36 in standard door (FR-IMP-10). */
  doorWidthM: 0.9144,
  wallHeightM: 2.75,
  floorToFloorM: 4.0,
  /** Doors must lie within this many wall thicknesses of each host wall (invariant 2). */
  doorHostWallToleranceThicknesses: 2,
} as const;

/** World scale targets (doc 07 §1a, FR-WLD-05, SCR-021). */
export const WORLD_SCALE_CONFIG = {
  /** Width of the player character: 2 × collider radius (doc 08 §1). */
  personWidthM: 0.56,
  /** Corridors are at least this many person widths after scaling. */
  corridorPersonWidths: 3,
  /** Doors are at least this many person widths after scaling (narrower ones are widened). */
  doorPersonWidths: 1.8,
  /** Largest world scale, derived or overridden. */
  maxWorldScale: 1.6,
} as const;
