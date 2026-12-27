/**
 * How well the game has run on this device, per style and graphics quality (SCR-2190). Kept
 * locally for working on performance: nothing shows it to the player and nothing sends it.
 */

/** Upper bounds (ms between drawn frames) of the first three buckets; the fourth is the rest. */
const BOUNDS_MS = [18, 34, 50] as const;
/** A longer gap is a hidden tab, an open menu or a floor load, not the frame rate. */
const GAP_MS = 250;
/** Play time after which what was counted is handed over, so a closed page loses little. */
const HAND_OVER_MS = 60_000;

/** The frames drawn under one style and quality. */
export interface PerfTally {
  readonly frames: number;
  /** Time those frames took to come round. */
  readonly ms: number;
  /** Frames by gap: up to 18 ms, 34 ms, 50 ms, and longer. */
  readonly buckets: readonly [number, number, number, number];
}

/** Tallies by `style/quality`. */
export type PerfRecord = Readonly<Record<string, PerfTally>>;

const EMPTY: PerfTally = { frames: 0, ms: 0, buckets: [0, 0, 0, 0] };

function sum(a: PerfTally, b: PerfTally): PerfTally {
  const [a0, a1, a2, a3] = a.buckets;
  const [b0, b1, b2, b3] = b.buckets;
  return {
    frames: a.frames + b.frames,
    ms: a.ms + b.ms,
    buckets: [a0 + b0, a1 + b1, a2 + b2, a3 + b3],
  };
}

function isTally(t: unknown): t is PerfTally {
  const v = t as Partial<PerfTally> | null;
  return (
    typeof v?.frames === "number" &&
    typeof v.ms === "number" &&
    Array.isArray(v.buckets) &&
    (v.buckets as unknown[]).length === 4 &&
    v.buckets.every((n) => typeof n === "number")
  );
}

/** The record in stored text; anything unreadable is left out. */
export function parsePerf(text: string | undefined): PerfRecord {
  try {
    const data: unknown = JSON.parse(text ?? "{}");
    return Object.fromEntries(
      Object.entries(data ?? {}).filter((e): e is [string, PerfTally] => isTally(e[1])),
    );
  } catch {
    return {};
  }
}

/** Two records added up. */
export function mergePerf(a: PerfRecord, b: PerfRecord): PerfRecord {
  const out: Record<string, PerfTally> = { ...a };
  for (const [key, tally] of Object.entries(b)) out[key] = sum(out[key] ?? EMPTY, tally);
  return out;
}

/** Counts drawn frames and hands the tallies over now and then. */
export class PerfTracker {
  private last: number | undefined;
  private held: PerfRecord = {};
  private heldMs = 0;

  constructor(private readonly handOver: (record: PerfRecord) => void = () => undefined) {}

  /** Notes a frame drawn at `now` (ms) under `key`. */
  drawn(now: number, key: string): void {
    const gap = this.last === undefined ? 0 : now - this.last;
    this.last = now;
    if (gap <= 0 || gap > GAP_MS) return;
    const buckets: [number, number, number, number] = [0, 0, 0, 0];
    const at = BOUNDS_MS.findIndex((bound) => gap <= bound);
    buckets[at < 0 ? 3 : (at as 0 | 1 | 2)] = 1;
    this.held = mergePerf(this.held, { [key]: { frames: 1, ms: gap, buckets } });
    this.heldMs += gap;
    if (this.heldMs >= HAND_OVER_MS) this.flush();
  }

  /** Hands over what has been counted since the last time. */
  flush(): void {
    if (this.heldMs === 0) return;
    const record = this.held;
    this.held = {};
    this.heldMs = 0;
    this.handOver(record);
  }
}
