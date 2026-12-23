/** Spike identifiers (doc 01 §8). */
export type SpikeId = "sp2" | "sp4";

/** Outcome of one spike run. `pass: null` means "needs another step" (e.g. restart Chrome). */
export interface SpikeResult {
  readonly id: SpikeId;
  readonly pass: boolean | null;
  readonly summary: string;
  readonly details: Readonly<Record<string, string | number | boolean>>;
  readonly durationMs: number;
}

/** Static description of a spike shown in Diagnostics. */
export interface SpikeInfo {
  readonly id: SpikeId;
  readonly title: string;
  readonly question: string;
  readonly passCondition: string;
}

/**
 * The checks shown in Diagnostics, numbered 1–2 (human feedback). They are the remaining spikes of
 * doc 01 §8 and keep those ids in code: SP-1 (text recognition) was retired (SCR-029), and SP-3 was
 * removed because it made the same request as Settings › Test connection from the same page; SP-5
 * (the code sandbox) was removed (SCR-985).
 */
export const SPIKES: readonly SpikeInfo[] = [
  {
    id: "sp2",
    title: "Check 1: Storage persistence",
    question: "Does IndexedDB persist across browser restarts for this page?",
    passCondition: "A marker written in one session is found after restarting Chrome.",
  },
  {
    id: "sp4",
    title: "Check 2: WebGL 2 performance",
    question: "How fast does this machine draw 10,000 instanced boxes?",
    passCondition: "At least 50 frames per second on average.",
  },
];
