import type { CommandQueue } from "./commands";
import type { Simulation } from "./simulation";

/**
 * Fixed-step accumulator (doc 08 §2): feeds real frame time to the simulation in 1/tickHz
 * steps, at most `maxStepsPerFrame` per frame, and reports the interpolation alpha.
 */
export class FixedStepLoop {
  private accumulator = 0;
  private last: number | undefined;

  constructor(
    private readonly sim: Simulation,
    private readonly queue: CommandQueue,
  ) {}

  /**
   * Advances by real time `nowMs`; returns the alpha between the last two snapshots. `speed` is
   * the game speed: simulated seconds per real second (SCR-1110).
   */
  frame(nowMs: number, speed = 1): { alpha: number; steps: number; dt: number } {
    const c = this.sim.config;
    const step = 1 / c.tickHz;
    const dt = this.last === undefined ? 0 : Math.min((nowMs - this.last) / 1000, c.maxFrameS);
    this.last = nowMs;
    this.accumulator += Math.max(0, dt) * speed;
    const maxSteps = Math.ceil(c.maxStepsPerFrame * Math.max(1, speed));
    let steps = 0;
    while (this.accumulator >= step && steps < maxSteps) {
      this.sim.step(this.queue.drain(this.sim.tick));
      this.accumulator -= step;
      steps += 1;
    }
    if (steps === maxSteps) this.accumulator = Math.min(this.accumulator, step);
    return { alpha: this.accumulator / step, steps, dt };
  }

  /** Forgets the last frame time, so a pause does not cause a time jump (doc 08 §2). */
  resume(): void {
    this.last = undefined;
    this.accumulator = 0;
  }
}
