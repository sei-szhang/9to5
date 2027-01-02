import { fillStation } from "../starting-point";
import { WEEKDAYS, type EpicDefinition, type TaskDefinition } from "../types";
import { deadlineMinute, formatClock, minutesOf, weekMinute } from "../time";
import { type Unlocked } from "../access";
import { type DayReport } from "../objectives";
import { RunItems } from "./items";
import { type EpicTask, type EpicView, type TaskAttempt } from "./types";

const DAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

/** The tasks of one epic, each after the tasks of the epic it requires; else in bank order. */
function chainOrder(tasks: readonly TaskDefinition[]): TaskDefinition[] {
  const byId = new Map(tasks.map((t) => [t.id, t]));
  const out = new Set<TaskDefinition>();
  const seen = new Set<string>();
  const visit = (t: TaskDefinition): void => {
    if (seen.has(t.id)) return;
    seen.add(t.id);
    for (const id of t.requires ?? []) {
      const before = byId.get(id);
      if (before) visit(before);
    }
    out.add(t);
  };
  for (const t of tasks) visit(t);
  return [...out];
}

/** Epics, task chains, unlocks and the day report. */
export abstract class RunEpics extends RunItems {
  /** The delivered Inbox offer of a task that can still be taken. */
  private inInbox(taskId: string): boolean {
    return [...this.offers.values()].some(
      (o) =>
        o.source === "mail" &&
        o.task.id === taskId &&
        o.status === "open" &&
        deadlineMinute(this.graced(o.deadline)) > this.now,
    );
  }

  /** An NPC's offer of that day was taken or has run out. */
  private usedUp(npcId: string, day: number): boolean {
    const made = this.offers.get(`${npcId}/${String(day)}`);
    return made !== undefined && made.status !== "open";
  }

  /** Today's offer that the run's Reputation does not open yet. */
  private heldBack(day: number, gate: { min?: number; max?: number } | undefined): boolean {
    return day === this.today().day && !this.gateOpen(gate);
  }

  /**
   * The offers of a task still to come: who or what makes them, and from which week minute. With
   * `anyStanding`, one that today's Reputation still holds back counts too.
   */
  private laterOffers(taskId: string, anyStanding = false): { at: number; text: string }[] {
    const today = this.today().day;
    const out: { at: number; text: string }[] = [];
    for (const c of this.files.setup.npcPlacements)
      for (const d of c.days) {
        const day = WEEKDAYS.indexOf(d.day);
        if (d.offer?.type !== "task" || d.offer.taskId !== taskId || day < today) continue;
        if (this.usedUp(c.id, day)) continue;
        if (deadlineMinute(d.offer.deadline) <= this.now) continue;
        if (!anyStanding && this.heldBack(day, d.offer.reputation)) continue;
        const room = this.roomOf(c.id);
        const where = room ? ` in room ${room}` : "";
        const name = this.personName(c.id);
        const text =
          day === today
            ? `Ask ${name}${where} for it`
            : `${name} offers it on ${DAY_NAMES[day] ?? d.day}`;
        out.push({ at: weekMinute(day, "09:00"), text });
      }
    this.files.playerSchedule.days.forEach((d, day) => {
      for (const e of d.emails) {
        if (this.delivered.has(e.id) || !e.offers?.some((o) => o.taskId === taskId)) continue;
        const at = weekMinute(day, e.at);
        const when = `${DAY_NAMES[day] ?? d.day} ${formatClock(minutesOf(e.at))}`;
        out.push({
          at,
          text: `It arrives by mail on ${when}`,
        });
      }
    });
    return out.sort((a, b) => a.at - b.at);
  }

  /**
   * Whether a task that is neither finished nor under way can no longer be had this week: nobody
   * offers it again, or a task it requires has expired.
   */
  private expiredTask(task: TaskDefinition, done: ReadonlySet<string>): boolean {
    const needed = (task.requires ?? []).filter((id) => !done.has(id));
    const lost = needed.some((id) => {
      const before = this.tasks.get(id);
      const underway = this.activeAttempts().some((a) => a.offer.task.id === id);
      return !!before && !underway && this.expiredTask(before, done);
    });
    if (lost) return true;
    if (this.inInbox(task.id) || this.laterOffers(task.id, true).length > 0) return false;
    return !this.meetings.some(
      (m) =>
        m.taskIds.includes(task.id) &&
        (this.canAcceptMeeting(m.id) || (this.onCalendar(m.id) && this.statusOf(m.id) !== "done")),
    );
  }

  /** What the player does next to get a task they have not accepted (SCR-360). */
  whereToGet(task: TaskDefinition): string {
    if (this.inInbox(task.id))
      return fillStation("Accept it in your Inbox, at your {station}", this.words);
    const meetings = this.meetings.filter((m) => m.taskIds.includes(task.id));
    const booked = meetings.find((m) => this.onCalendar(m.id) && this.statusOf(m.id) !== "done");
    if (booked) return `It is part of the meeting "${booked.title}"`;
    const invite = meetings.find((m) => this.invited(m) && this.canAcceptMeeting(m.id));
    if (invite) return `Accept the invitation to "${invite.title}" in your Inbox`;
    return this.laterOffers(task.id)[0]?.text ?? "It is not offered again this week";
  }

  /**
   * What an NPC says about chained tasks that involve them and cannot be taken from them yet:
   * what has to be finished first, or where to accept the task (SCR-360).
   */
  chainHints(npcId: string): string[] {
    const keys = new Set(this.personKeyOf(npcId));
    const own = this.files.setup.npcPlacements.find((c) => c.id === npcId);
    const today = own?.days[this.today().day % WEEKDAYS.length]?.offer;
    const offersToday = today?.type === "task" ? today.taskId : undefined;
    const attempts = [...this.attempts.values()];
    const started = new Set(attempts.map((a) => a.offer.task.epicId));
    return this.files.taskBank.tasks.flatMap((t) => {
      if (!t.requires && t.epicId === undefined) return [];
      if (attempts.some((a) => a.offer.task.id === t.id)) return [];
      const a = t.activity;
      const about =
        (a.type === "talk" && keys.has(a.personKey)) ||
        (a.type === "fetch" && keys.has(a.recipientKey));
      const mine = offersToday === t.id;
      // Only what the player has heard of: nothing about tasks still hidden from them.
      const known = this.inInbox(t.id) || (t.epicId !== undefined && started.has(t.epicId));
      if (!mine && !(about && known)) return [];
      const waiting = this.missingRequirements(t);
      if (waiting.length > 0) {
        const first = waiting.map((w) => `"${w}"`).join(" and ");
        return [`"${t.title}" comes after ${first}. Finish that first.`];
      }
      // Their own offer is on the panel already.
      return mine ? [] : [`About "${t.title}": ${this.whereToGet(t)}.`];
    });
  }

  /** The epics the player has started (accepted one of their tasks), in bank order. */
  epics(): EpicView[] {
    const done = this.finishedTaskIds();
    const attempts = [...this.attempts.values()];
    return (this.files.taskBank.epics ?? [])
      .filter((e) => attempts.some((a) => a.offer.task.epicId === e.id))
      .map((epic) => {
        const tasks = chainOrder(this.files.taskBank.tasks.filter((t) => t.epicId === epic.id)).map(
          (task): EpicTask => {
            const waitingFor = this.missingRequirements(task);
            const active = attempts.some(
              (a) => a.status === "active" && a.offer.task.id === task.id,
            );
            const state = done.has(task.id)
              ? "done"
              : active
                ? "active"
                : this.expiredTask(task, done)
                  ? "expired"
                  : waitingFor.length > 0
                    ? "locked"
                    : "open";
            return { task, state, waitingFor, next: this.whereToGet(task) };
          },
        );
        const missed = attempts.filter(
          (a) => a.offer.task.epicId === epic.id && a.status === "completed" && a.quality !== 1,
        );
        const ids = missed.flatMap((a) => a.offer.task.reward.unlock ?? []);
        const stillLocked = [...new Set(ids)]
          .filter((id) => this.access.isLocked(id))
          .map((id) => this.access.nameOf(id));
        return { epic, tasks, stillLocked, done: tasks.filter((t) => t.state === "done").length };
      });
  }

  /** Pays the epic's reward when `a` finished its last task; returns the epic, once. */
  protected completeEpic(
    a: TaskAttempt,
  ): { epic: EpicDefinition; unlocked?: Unlocked } | undefined {
    const epic = this.files.taskBank.epics?.find((e) => e.id === a.offer.task.epicId);
    if (!epic) return undefined;
    const source = `epic:${epic.id}`;
    if (this.earnings.some((e) => e.source === source)) return undefined;
    const done = this.finishedTaskIds();
    if (this.files.taskBank.tasks.some((t) => t.epicId === epic.id && !done.has(t.id)))
      return undefined;
    const { ep = 0, pp = 0, unlock = [] } = epic.reward ?? {};
    this.earn({ day: this.today().day, ep, pp, source });
    const unlocked = this.access.unlock(unlock);
    return unlocked ? { epic, unlocked } : { epic };
  }

  protected announce(u: Unlocked | undefined): boolean {
    if (!u) return false;
    for (const fn of this.unlockListeners) fn(u);
    return true;
  }

  /** Calls `fn` at a day's midday check-in when the player is behind; returns the unsubscribe. */
  onCheckIn(fn: (r: DayReport) => void): () => void {
    this.checkInListeners.add(fn);
    return () => this.checkInListeners.delete(fn);
  }
}
