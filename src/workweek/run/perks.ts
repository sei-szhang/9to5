import {
  dayReport,
  goalNames,
  objectiveDay,
  type ChallengePath,
  type DayReport,
  type ScenarioRules,
  withoutEp,
} from "../objectives";
import { minutesOf } from "../time";
import { WEEKDAYS } from "../types";
import { type PerkId } from "../perks";
import { meetingStatus } from "../meetings";
import { RunMeetings } from "./meetings";
import { type CheatCode, type TeleportCheck } from "./types";

/** Perk tuning (SCR-1300): the walking perks, and how long a teleport takes to recharge. */
const BRISK_BONUS = 0.15;
/** Errand Runner: what each finished task adds to the pace. */
const ERRAND_BONUS = 0.05;

const TELEPORT_COOLDOWN_MINUTES = 240;

/** Perks, Challenge misses and teleporting. */
export abstract class RunPerks extends RunMeetings {
  /** Where the player stands on a 0-based weekday's objectives; undefined when it has none. */
  dayReport(day: number): DayReport | undefined {
    const bank = this.files.taskBank;
    const report = dayReport(
      this.scenarioRules,
      {
        names: goalNames(this.files),
        reputation: this.reputation,
        social: this.social,
        ppOn: (d) => this.earnings.filter((e) => e.day === d).reduce((s, e) => s + e.pp, 0),
        finished: this.finishedTaskIds(),
        epicTasks: (id) => bank.tasks.filter((t) => t.epicId === id).map((t) => t.id),
        lowestReputation: (d) =>
          Math.min(this.lowReputation.get(d) ?? this.reputation, this.reputation),
        helpOn: (d) => this.helpByDay.get(d) ?? 0,
        collected: this.picked.size,
        gamesOn: (d) => this.gamesWon(d),
        reputationRange: this.files.rules.reputation,
        minimumReputation: this.minReputation,
      },
      day,
    );
    if (!report) return undefined;
    // Where the run pays no EP, a bonus goal names none.
    return this.judged(
      day,
      this.earnsEp ? report : { ...report, bonus: report.bonus.map(withoutEp) },
    );
  }

  /** A day's report after what overrides its goals: a tester code, or a lost run. */
  private judged(day: number, report: DayReport): DayReport {
    if (this.cheats.has("win")) return { ...report, passed: true };
    // The day Reputation fell below the minimum is not passed, whatever its goals say (SCR-1450).
    return this.lost && day === this.today().day ? { ...report, passed: false } : report;
  }

  /** Games of objects finished on a 0-based weekday; practice does not count. */
  private gamesWon(day: number): number {
    const weekday = WEEKDAYS[day] ?? "fri";
    return [...this.objectGames.values()].filter(
      (a) =>
        a.status === "completed" &&
        a.outcome !== "failed" &&
        a.id.startsWith("object:") &&
        a.id.endsWith(`:${weekday}`),
    ).length;
  }

  /**
   * Ends a day's objectives: pays the EP of the bonus goals met on a passed day, once, and returns
   * the report (undefined when the day asks for nothing).
   */
  closeDay(day: number): DayReport | undefined {
    const report = this.dayReport(day);
    if (!report?.passed) return report;
    report.bonus.forEach((b, i) => {
      const source = `bonus:${String(day)}:${String(i)}`;
      if (!b.met || this.earnings.some((e) => e.source === source)) return;
      this.earn({ day, ep: b.ep ?? 0, pp: 0, source });
    });
    this.changed();
    return report;
  }

  /** Sends today's midday check-in once, when the time has come and the day is not on track. */
  protected checkIn(): void {
    const { day, minute } = this.today();
    const at = objectiveDay(this.scenarioRules, day)?.checkIn?.at;
    if (at === undefined || this.checkedIn.has(day) || minute < minutesOf(at)) return;
    this.checkedIn.add(day);
    const report = this.dayReport(day);
    if (report && !report.passed) for (const fn of this.checkInListeners) fn(report);
  }

  /** The rules of a Challenge scenario (SCR-1630); undefined otherwise. */
  get challenge(): ScenarioRules["challenge"] {
    return this.scenarioRules.challenge;
  }

  /** How many more misses a Challenge survives; undefined elsewhere. */
  get spareMisses(): number | undefined {
    const c = this.challenge;
    if (!c) return undefined;
    return Math.max(0, Math.floor((this.reputation - this.minReputation) / c.missCost));
  }

  /** A tester code typed in chat (SCR-1751); the caller ends the week for "win". */
  useCheat(code: CheatCode): void {
    this.cheats.add(code);
    if (code === "unl") this.announce(this.access.unlockAll());
    if (code === "win") {
      this.lost = false;
      this.won = this.challenge !== undefined;
    }
    this.changed();
  }

  /** True once nothing more can be played: the run is lost, or a Challenge is won. */
  get over(): boolean {
    return this.lost || this.won;
  }

  /** A miss of a Challenge costs a life's worth of Reputation; elsewhere nothing happens. */
  protected miss(): void {
    const c = this.challenge;
    if (!c) return;
    this.misses += 1;
    this.changeReputation(-c.missCost);
  }

  /** The path of a Challenge whose trophy stands at `placementId`. */
  trophyPath(placementId: string): ChallengePath | undefined {
    return this.challenge?.paths.find((p) => p.trophy === placementId);
  }

  /** True once the last task of `path` is answered. */
  pathDone(path: ChallengePath): boolean {
    return this.finishedTaskIds().has(path.finalTask);
  }

  /** True when the trophy at `placementId` can be taken: its path is done and the run goes on. */
  trophyReady(placementId: string): boolean {
    const path = this.trophyPath(placementId);
    return path !== undefined && !this.over && !this.trophyGone(placementId) && this.pathDone(path);
  }

  /** True once the player played on past the trophy at `placementId` (SCR-2640). */
  trophyGone(placementId: string): boolean {
    return this.trophiesGone.has(placementId);
  }

  /** True when another path's trophy is still to be had, so this one may be left behind. */
  canLeaveTrophy(placementId: string): boolean {
    return (
      this.trophyReady(placementId) &&
      (this.challenge?.paths.some((p) => p.trophy !== placementId && !this.trophyGone(p.trophy)) ??
        false)
    );
  }

  /** Plays on past a ready trophy, which cannot be taken after that. False when it must stay. */
  leaveTrophy(placementId: string): boolean {
    if (!this.canLeaveTrophy(placementId)) return false;
    this.trophiesGone.add(placementId);
    this.changed();
    return true;
  }

  /** Takes a ready trophy: the Challenge is won and over. False when it is not ready. */
  takeTrophy(placementId: string): boolean {
    if (!this.trophyReady(placementId)) return false;
    this.won = true;
    this.changed();
    return true;
  }

  /** True when the run has this perk (SCR-1290). */
  hasPerk(id: PerkId): boolean {
    return this.scenarioRules.perks?.includes(id) ?? false;
  }

  /** The tooltip of a button that needs a perk this run could have had and does not. */
  perkLock(id: PerkId): string | undefined {
    const name = this.scenarioRules.lockedPerks?.[id];
    return name === undefined ? undefined : `Unlocks with perk: ${name}`;
  }

  /** How much faster the player walks: Brisk Walk and Errand Runner add up (SCR-1750). */
  walkPace(): number {
    const brisk = this.hasPerk("brisk-walk") ? BRISK_BONUS : 0;
    const errands = this.hasPerk("second-wind") ? ERRAND_BONUS * this.tasksDone() : 0;
    return 1 + brisk + errands;
  }

  /** Finished tasks of this run; games played at objects do not count. */
  private tasksDone(): number {
    return [...this.attempts.values()].filter((a) => a.status === "completed").length;
  }

  /** Game minutes until a teleport perk can be used again; 0 when it is ready. */
  teleportWait(id: PerkId): number {
    return Math.max(0, (this.teleportReady.get(id) ?? 0) - this.now);
  }

  /** Game minutes a teleport takes to recharge with the run's perks. */
  get teleportRecharge(): number {
    return TELEPORT_COOLDOWN_MINUTES * (this.hasPerk("quick-recharge") ? 0.5 : 1);
  }

  /** Starts a teleport's cooldown; false when the run lacks the perk or it is recharging. */
  useTeleport(id: PerkId): boolean {
    if (!this.hasPerk(id) || this.teleportWait(id) > 0) return false;
    this.teleportReady.set(id, this.now + this.teleportRecharge);
    this.changed();
    return true;
  }

  /** Whether the player has been in a room this run. */
  hasEntered(floorId: string, spaceId: string): boolean {
    return this.entered.has(`${floorId}/${spaceId}`);
  }

  /** Help charges the player can hold. */
  get helpCharges(): number {
    return this.hasPerk("two-in-the-tank") ? 2 : 1;
  }

  /**
   * The help cooldown state: ready now, or minutes until it is. Charges refill one at a time, so
   * with two of them help stays ready while one is left.
   */
  get help(): {
    readonly ready: boolean;
    readonly minutesLeft: number;
    readonly uses: number;
    readonly charges: number;
    /** Minutes until each used charge is back, the next one first. */
    readonly recharge: readonly number[];
  } {
    const cd = this.helpCooldownMinutes;
    const refilling = Math.max(0, this.helpFullAt - this.now);
    const charges = this.helpCharges - Math.ceil(refilling / cd);
    const minutesLeft = charges > 0 ? 0 : refilling - (this.helpCharges - 1) * cd;
    const ready = Math.max(0, charges);
    const used = this.helpCharges - ready;
    const recharge = Array.from({ length: used }, (_, i) => refilling - (used - 1 - i) * cd);
    return {
      ready: ready > 0 && !this.challenge,
      minutesLeft,
      uses: this.helpUses,
      charges: ready,
      recharge,
    };
  }

  /** A hint about what to do next costs a help: false (nothing spent) while it cools down. */
  useHint(): boolean {
    if (!this.help.ready) return false;
    this.spendHelp();
    this.changed();
    return true;
  }

  /** Whether the calendar teleport to the meeting's entrance can be used now. */
  canTeleport(id: string): TeleportCheck {
    const m = this.meeting(id);
    if (!m || !this.onCalendar(id))
      return {
        ok: false,
        reason: "unknown",
        message: "That meeting is not on your calendar.",
      };
    const st = this.meetingStates.get(id);
    if (st?.teleported)
      return {
        ok: false,
        reason: "used",
        message: "You already used the teleport for this meeting.",
      };
    if (meetingStatus(m, this.now, this.joinMinutes) !== "starting")
      return {
        ok: false,
        reason: "not-starting",
        message: `Teleport works only while the meeting is starting (the first ${String(this.joinMinutes)} minutes).`,
      };
    const locked = this.access.message(m.floorId) ?? this.access.message(m.entranceConnectionId);
    if (locked !== undefined) return { ok: false, reason: "locked", message: locked };
    return { ok: true, meeting: m };
  }

  /**
   * Uses the meeting's one teleport: the caller moves the player to the entrance
   * ({@link entranceSpot}). Returns the check; on success the teleport is spent.
   */
  teleport(id: string): TeleportCheck {
    const check = this.canTeleport(id);
    if (!check.ok) return check;
    this.meetingState(id).teleported = true;
    this.changed();
    return check;
  }
}
