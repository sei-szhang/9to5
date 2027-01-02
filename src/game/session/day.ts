import { DAY_GAME_MINUTES, DAY_START_MINUTE, clockLabelSeconds, dayTime } from "../../sim";
import { entranceSpot, type RoomEntrance } from "../../workweek";
import { type SpawnPoint } from "../../world";
import { SessionView } from "./view";
import { inSteps } from "./in-steps";
import { noKeys } from "../input";
import { releaseSticks } from "../touch-controls";
import { type HudState } from "./types";

/** End of day: fade out, stay dark, fade in (issue #29). */
const NIGHT_FADE_MS = 1000;

const NIGHT_DARK_MS = 1000;

const NIGHT_TOTAL_MS = 2 * NIGHT_FADE_MS + NIGHT_DARK_MS;

/** The longest step coworkers are moved by when the clock jumps: short enough to walk true. */
const CATCH_UP_STEP_S = 0.2;

/** Screen darkness during the end-of-day transition, `t` ms after 17:00. */
function nightOpacity(t: number): number {
  if (t < NIGHT_FADE_MS) return t / NIGHT_FADE_MS;
  if (t < NIGHT_FADE_MS + NIGHT_DARK_MS) return 1;
  return Math.max(0, 1 - (t - NIGHT_FADE_MS - NIGHT_DARK_MS) / NIGHT_FADE_MS);
}

/** The workday clock, night and moving between days. */
export abstract class SessionDay extends SessionView {
  protected clock(): HudState["clock"] {
    const len = this.options.dayLengthMinutes;
    if (len === undefined) return undefined;
    const t = dayTime(this.sim.gameSeconds - this.dayStartSeconds, len, this.day);
    return {
      label: t.label,
      labelSeconds: clockLabelSeconds(t.minuteOfDay, t.second),
      dayName: t.dayName,
      progress: t.progress,
      day: this.day,
      minute: t.minuteOfDay,
    };
  }

  /**
   * At 17:00 the screen fades to dark, the player is put back at the day's start point and the next
   * day begins at 9:00 (issue #29). With `onDayEnd`, the session first holds at 17:00 and reports
   * the day; {@link nextDay} then runs the fade. Returns true while either happens (the simulation
   * holds).
   */
  protected updateNight(now: number): boolean {
    const len = this.options.dayLengthMinutes;
    if (len === undefined) return false;
    if (this.dayOver) return true;
    if (this.nightStart === undefined) {
      if (!dayTime(this.sim.gameSeconds - this.dayStartSeconds, len).ended) return false;
      if (this.options.onDayEnd) {
        this.dayOver = true;
        this.options.onDayEnd(this.day);
        return true;
      }
      this.startNight(now);
    }
    const t = now - (this.nightStart ?? now);
    if (t >= NIGHT_FADE_MS && !this.nightRespawned) {
      this.nightRespawned = true;
      this.beginDay(this.day + 1);
    }
    this.nightFade = nightOpacity(t);
    if (t < NIGHT_TOTAL_MS) return true;
    this.nightStart = undefined;
    this.nightFade = 0;
    return false;
  }

  /**
   * Ends the day at once: the run is lost (SCR-1450), or /win ends `day`, the last one. Holds
   * like 17:00 does.
   */
  endDayNow(day = this.day): void {
    if (this.dayOver || !this.options.onDayEnd) return;
    this.day = day;
    if (this.options.stats) this.options.stats.day = day;
    this.nightStart = undefined;
    this.nightFade = 0;
    this.dayOver = true;
    this.options.onDayEnd(this.day);
  }

  private startNight(now: number): void {
    this.nightStart = now;
    this.nightRespawned = false;
  }

  /** Respawns at the start point (doors close) and starts `day` at 9:00. */
  private beginDay(day: number): void {
    this.sim.respawn(this.spawn);
    this.letGo();
    this.route = undefined;
    this.walkedFrom = undefined;
    this.countedRoom = "";
    this.day = day;
    this.renderer.setDay(day);
    this.dayStartSeconds = this.sim.gameSeconds;
    if (this.options.stats) this.options.stats.day = day;
    this.countRoom();
    this.loop.resume();
  }

  /**
   * Drops what was steering the player, so that a day starts standing (SCR-2581): held keys, the
   * mouse, the joystick, and any walk ordered but not yet begun.
   */
  private letGo(): void {
    Object.assign(this.keys, noKeys());
    releaseSticks();
    this.holding = false;
    this.lastDir = [0, 0];
    this.toFace = undefined;
    this.queue.clear();
  }

  /** Where the player would stand outside a room's entrance (builds that floor if needed). */
  entranceSpot(entrance: RoomEntrance): SpawnPoint | undefined {
    return entranceSpot(this.models.get(entrance.floorId), entrance);
  }

  /**
   * Moves the player straight to `spot`, on any floor (the meeting teleport, SCR-140). Any walk or
   * route stops and doors close, as at a respawn.
   */
  teleportTo(spot: SpawnPoint): void {
    this.sim.respawn(spot);
    this.route = undefined;
    this.toFace = undefined;
    this.walkedFrom = undefined;
    this.countRoom();
    this.warps += 1;
    this.options.onHud(this.hud(undefined));
  }

  /**
   * Jumps the clock forward to `minute` of today (the end of a meeting, SCR-210). Due mail and
   * deadlines follow when the HUD reports the new time. Coworkers walk through the time skipped,
   * so they are where they would have been had it passed (SCR-2451).
   */
  advanceClockTo(minute: number): void {
    const len = this.options.dayLengthMinutes;
    const now = this.clock()?.minute;
    if (len === undefined || now === undefined || minute <= now) return;
    // Half a game second past the minute, so rounding never lands just before it.
    const into = ((minute - DAY_START_MINUTE + 1 / 120) / DAY_GAME_MINUTES) * len * 60;
    const target = this.sim.gameSeconds - into;
    inSteps(this.dayStartSeconds - target, CATCH_UP_STEP_S, (dt) => {
      this.dayStartSeconds -= dt;
      this.stepWalkers(dt);
    });
    this.dayStartSeconds = target;
    this.options.onHud(this.hud(undefined));
  }

  /** The workday being played (0 = Monday). */
  get currentDay(): number {
    return this.day;
  }

  /** After the end-of-day scorecard: fade out, respawn and start the next day (issue #29). */
  nextDay(): void {
    if (!this.dayOver) return;
    this.dayOver = false;
    this.startNight(performance.now());
  }

  /**
   * Starts `day` at 9:00 from the start point right away (a save, or the start of the run;
   * SCR-039), fading in from dark.
   */
  restartAt(day: number): void {
    this.dayOver = false;
    this.beginDay(day);
    // Pretend the night's dark part just ended, so the screen fades in.
    this.nightRespawned = true;
    this.nightStart = performance.now() - NIGHT_FADE_MS - NIGHT_DARK_MS;
    // Dark at once: the HUD's last report would let the morning's briefing show before the fade.
    this.nightFade = 1;
    this.options.onHud(this.hud(undefined));
  }
}
