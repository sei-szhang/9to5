import type { ClockPort } from "../../src/core";

/** {@link ClockPort} that only moves when told to. */
export class ManualClock implements ClockPort {
  constructor(private t = 0) {}

  /** Current time in ms. */
  now(): number {
    return this.t;
  }

  /** Moves time forward. */
  advance(ms: number): void {
    this.t += ms;
  }
}
