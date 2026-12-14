/** Monotonic time source in milliseconds; replaced by a manual clock in tests (doc 02 §4). */
export interface ClockPort {
  now(): number;
}
