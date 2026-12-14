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
  dbVersion: 1,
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
