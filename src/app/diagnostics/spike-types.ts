/** Spike identifiers (doc 01 §8). */
export type SpikeId = "sp1" | "sp2" | "sp3" | "sp4" | "sp5";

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

/** The spikes in doc 01 §8. SP-5 arrived with the code runner in M2. */
export const SPIKES: readonly SpikeInfo[] = [
  {
    id: "sp1",
    title: "SP-1 Offline OCR",
    question: "Does Tesseract.js run fully offline inside 9to5.html from file://?",
    passCondition: "Fixture room labels are read with the network disabled.",
  },
  {
    id: "sp2",
    title: "SP-2 Storage persistence",
    question: "Does IndexedDB persist across browser restarts for this page?",
    passCondition: "A marker written in one session is found after restarting Chrome.",
  },
  {
    id: "sp3",
    title: "SP-3 Language model endpoint",
    question: "Can this page call the configured LLM endpoint (CORS, null origin)?",
    passCondition: '"Test connection" succeeds from this page.',
  },
  {
    id: "sp4",
    title: "SP-4 WebGL 2 performance",
    question: "How fast does this machine draw 10,000 instanced boxes?",
    passCondition: "At least 50 frames per second on average.",
  },
  {
    id: "sp5",
    title: "SP-5 Code sandbox",
    question:
      "Can a blob worker run challenge code from file:// with network APIs removed and a hard time limit?",
    passCondition:
      "Sample pack solutions pass; an infinite loop is stopped within 1.5 s; network APIs are gone.",
  },
];
