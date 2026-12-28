/**
 * Auto play's waiting: the clock runs to a later time of today in a moment, not at once, so that
 * the player sees it pass and can step in (docs/spec/autoplay.md). No DOM.
 */

/** Real milliseconds a wait takes, however far off its end is. */
export const WAIT_MS = 2000;

/** One run of the clock at a time; whoever drives it calls {@link ClockRun.advance}. */
export class ClockRun {
  private leg: { readonly from: number; readonly to: number; spent: number } | undefined;

  constructor(
    private readonly minute: () => number,
    private readonly skipTo: (minute: number) => void,
  ) {}

  /** The time being run to; undefined when the clock is left alone. */
  get until(): number | undefined {
    return this.leg?.to;
  }

  /** Starts running the clock to `to` (minutes since midnight). */
  start(to: number): void {
    const from = this.minute();
    this.leg = to > from ? { from, to, spent: 0 } : undefined;
  }

  /** `ms` of real time have passed: moves the clock on, whole minutes until the end. */
  advance(ms: number): void {
    const leg = this.leg;
    if (!leg) return;
    leg.spent += ms;
    const share = Math.min(1, leg.spent / WAIT_MS);
    if (share === 1) this.leg = undefined;
    this.skipTo(Math.floor(leg.from + (leg.to - leg.from) * share));
  }
}
