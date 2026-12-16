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

/** Parameters of the feasibility spikes (doc 01 §8). */
export const SPIKE_CONFIG = {
  /** SP-1: minimum share of fixture room labels OCR must read exactly. */
  sp1MinLabelRecall: 0.8,
  /** SP-1: crop around a label anchor (the text baseline), in source pixels. */
  sp1CropHalfWidthPx: 30,
  sp1CropAbovePx: 16,
  sp1CropBelowPx: 4,
  /** SP-1: upscale factor applied to crops before recognition (ADR-009). */
  sp1UpscaleFactor: 3,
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

/** Code runner limits (doc 09 §9, ADR-014, spike SP-5). */
export const CODE_RUNNER_CONFIG = {
  /** Time limit per test batch or snippet; the worker is terminated after it. */
  timeLimitMs: 1_000,
  /** SP-5 pass mark: an infinite loop must be stopped within this time. */
  sp5MaxTerminateMs: 1_500,
  /** Maximum captured console lines per run. */
  maxLogLines: 200,
} as const;

/** Size limits for untrusted imports (doc 02 §8, NFR-SEC-01). */
export const IMPORT_LIMITS = {
  /** Largest JSON file accepted (building exports with images, content packs). */
  maxJsonChars: 60_000_000,
  /** Image limits for screenshots. */
  maxImageSidePx: 8_000,
  maxImageMegapixels: 40,
} as const;

/** Content validator limits and balance-report estimates (doc 13 §13). */
export const CONTENT_VALIDATION = {
  maxLineChars: 280,
  maxSubjectChars: 80,
  maxBodyChars: 1_200,
  minChoiceOptions: 2,
  maxChoiceOptions: 4,
  minQuizQuestions: 3,
  maxQuizQuestions: 5,
  minVisibleTests: 2,
  minRubricCriteria: 2,
  rubricWeightTolerance: 0.01,
  /** Workday bounds for times in packs. */
  dayStart: "09:00",
  dayEnd: "17:00",
  days: 5,
  /** Balance report: game minutes per objective type (reference validator values). */
  travelMinutes: 25,
  challengeMinutes: { write: 60, predict: 20, bug: 30 },
  defaultChallengeMinutes: 30,
  trainingExtraMinutes: 15,
  defaultTrainingMinutes: 30,
  defaultWaitMinutes: 30,
  talkMinutes: 4,
  openAnswerMinutes: 20,
  /** Needs activities per day, status review and final presentation. */
  overheadMinutes: 5 * 100 + 30 + 60,
  gameMinutesPerDay: 480,
  minContentRatio: 1.2,
  maxContentRatio: 2.5,
} as const;
