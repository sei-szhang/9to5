import type { FpsCap } from "../../core";

/** Auto looks at this many drawn frames at a time. */
const WINDOW_FRAMES = 120;
/** A frame that took longer than this to come round counts as late (under 40 a second). */
const LATE_MS = 25;
/** Auto drops to 30 once more than this share of a window was late. */
const LATE_SHARE = 0.25;
/** A longer gap is a hidden tab or a floor load, not the frame rate. */
const GAP_MS = 250;
/** Auto lifts its limit after this long with every frame drawn well within a 60th. */
const RECOVER_MS = 10_000;
const LIGHT_MS = 8;
/** Screen refreshes jitter: a frame this close to its time is on time. */
const SLACK_MS = 2;

/** Decides which screen refreshes the game draws (the Frame rate limit setting). */
export class FrameCap {
  private mode: FpsCap = "off";
  private next = 0;
  private last: number | undefined;
  private frames = 0;
  private late = 0;
  private lightSince: number | undefined;
  private slowed = false;

  set(mode: FpsCap): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.slowed = false;
    this.restart();
  }

  /** The limit in force, frames a second. */
  limit(): number | undefined {
    if (this.mode === "off") return undefined;
    if (this.mode === "auto") return this.slowed ? 30 : undefined;
    return Number(this.mode);
  }

  /** Whether to draw at this screen refresh (`now` in ms). */
  due(now: number): boolean {
    const limit = this.limit();
    if (limit === undefined) return true;
    if (now < this.next - SLACK_MS) return false;
    const period = 1000 / limit;
    this.next = this.next < now - period ? now + period : this.next + period;
    return true;
  }

  /** Notes a drawn frame and what drawing it cost. */
  drawn(now: number, costMs: number): void {
    const gap = this.last === undefined ? 0 : now - this.last;
    this.last = now;
    if (this.mode !== "auto" || gap > GAP_MS) return;
    if (this.slowed) {
      if (costMs > LIGHT_MS) this.lightSince = undefined;
      else if (this.lightSince === undefined) this.lightSince = now;
      else if (now - this.lightSince >= RECOVER_MS) {
        this.slowed = false;
        this.restart();
      }
      return;
    }
    this.frames += 1;
    if (gap > LATE_MS) this.late += 1;
    if (this.frames < WINDOW_FRAMES) return;
    this.slowed = this.late > WINDOW_FRAMES * LATE_SHARE;
    this.restart();
  }

  private restart(): void {
    this.frames = 0;
    this.late = 0;
    this.lightSince = undefined;
  }
}
