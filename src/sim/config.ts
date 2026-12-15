/** Simulation tunables (doc 08 §2, §4, §6). Lengths in meters, times in seconds. */
export const SIM_CONFIG = {
  tickHz: 30,
  maxStepsPerFrame: 5,
  /** Longest frame gap fed to the accumulator (after a stall). */
  maxFrameS: 0.25,
  walkSpeed: 2.2,
  hurrySpeed: 3.3,
  accel: 14,
  turnRate: 12,
  arrivalTolerance: 0.15,
  playerRadius: 0.28,
  /** Allowed overlap with blocked cells (doc 08 §4 invariant). */
  maxOverlap: 0.02,
  /** Longest sub-step of a collision move. */
  collisionStepM: 0.05,
  /** Diagonal nudge around outside corners. */
  cornerNudgeM: 0.05,
  fadeS: 0.35,
  /** Stride used to advance the walk cycle with distance (no foot sliding). */
  strideM: 1.4,
  /** Ticks without progress on a path before re-pathing. */
  stuckTicks: 15,
} as const;

/** Copy of {@link SIM_CONFIG} with numbers widened, so tests can tweak values. */
export type SimConfig = { readonly [K in keyof typeof SIM_CONFIG]: number };
