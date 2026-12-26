import { REPUTATION_MARKS, markPassed } from "../thoughts";
import { Rng } from "../../core";
import { RunSocial } from "./social";

/** Stable 32-bit hash of a string (FNV-1a), for per-event random streams. */
export function hashString(s: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** Reputation changes. */
export abstract class RunReputation extends RunSocial {
  /** Adds `delta` to Reputation within the rules' range, keeping the day's lowest value. */
  protected changeReputation(change: number): void {
    const delta = this.softened(change);
    const r = this.files.rules.reputation;
    const before = this.reputation;
    this.reputation = Math.max(r.min, Math.min(r.max, before + delta));
    const { day } = this.today();
    this.lowReputation.set(day, Math.min(this.lowReputation.get(day) ?? before, this.reputation));
    if (this.reputation < this.minReputation) this.lost = true;
    const mark = markPassed(REPUTATION_MARKS, before, this.reputation);
    if (mark !== undefined) this.think({ topic: "reputation", mark });
  }

  /** The Reputation the run must not fall below; 0 unless the scenario says (SCR-1450). */
  get minReputation(): number {
    return this.scenarioRules.minReputation ?? 0;
  }

  /** True once Reputation has been below {@link minReputation}: the run is over. */
  get belowMinimum(): boolean {
    return this.lost;
  }

  /** A Reputation change as it lands: Thick Skin halves a loss (SCR-1290). */
  softened(delta: number): number {
    return delta < 0 && this.hasPerk("thick-skin") ? -Math.ceil(-delta / 2) : delta;
  }

  protected newDayPerks(): void {
    this.helpFullAt = 0;
    this.windUntil = 0;
    this.teleportReady.clear();
  }

  protected rng(event: string): Rng {
    return new Rng(hashString(`${String(this.seed)}:${event}`));
  }
}
