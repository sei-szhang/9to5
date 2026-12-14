import type { ClockPort } from "../core";

/** Monotonic browser clock based on `performance.now()`. */
export class SystemClock implements ClockPort {
  /** Milliseconds since page load. */
  now(): number {
    return performance.now();
  }
}
