import { type KeptItem, type TaskDefinition } from "../types";
import { deadlineMinute, formatClock, minutesOf, weekMinute } from "../time";
import { objectiveDay } from "../objectives";
import { endingOf, type Ending, type Farewell } from "../endings";
import { completeSets } from "../collectibles";
import { personalityLook } from "../personality";
import { RunHelp } from "./help";
import { type GoHome, type InventoryEntry, type TaskAttempt } from "./types";
import { DAY_END } from "./shared";

function placeKeyOf(t: TaskDefinition): string | undefined {
  const a = t.activity;
  return a.type === "trivia" || a.type === "minigame" ? a.placeKey : undefined;
}

/** Places, fetched items and going home. */
export abstract class RunItems extends RunHelp {
  /** The room number (or name) an NPC sits in, if the plan labels it. */
  roomOf(npcId: string): string | undefined {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return c ? this.roomLabels.get(`${c.floorId}/${c.spaceId}`) : undefined;
  }

  /** The room number (or name) of a room by floor and space id, if the plan labels it. */
  roomLabel(floorId: string, spaceId: string): string | undefined {
    return this.roomLabels.get(`${floorId}/${spaceId}`);
  }

  /** Where a pickup key's item is: "Floor room label", for the task list. */
  pickupLabel(pickupKey: string): string | undefined {
    const id = this.files.setup.objectBindings.find((b) => b.key === pickupKey)?.placementId;
    const p = this.files.furnishingLayout.placements.find((x) => x.id === id);
    if (!p) return undefined;
    const room = this.roomLabel(p.floorId, p.spaceId);
    return room ? `in room ${room}` : undefined;
  }

  // --- Tasks played at a place (SCR-570) ---

  /** The object a task is played at; undefined when it opens anywhere. */
  placeOf(
    task: TaskDefinition,
  ): { readonly placementId: string; readonly name: string; readonly room?: string } | undefined {
    const key = placeKeyOf(task);
    if (key === undefined) return undefined;
    const id = this.files.setup.objectBindings.find((b) => b.key === key)?.placementId;
    const p = this.files.furnishingLayout.placements.find((x) => x.id === id);
    if (!p) return undefined;
    const def = this.files.furnishingBank.definitions.find((d) => d.id === p.furnishingId);
    const room = this.roomLabel(p.floorId, p.spaceId);
    return {
      placementId: p.id,
      name: (def?.label ?? "object").toLowerCase(),
      ...(room === undefined ? {} : { room }),
    };
  }

  /** "at the copier in room 110", for the task list and offers. */
  placeText(task: TaskDefinition): string | undefined {
    const place = this.placeOf(task);
    if (!place) return undefined;
    return `at the ${place.name}${place.room === undefined ? "" : ` in room ${place.room}`}`;
  }

  /** The place an attempt must be played at: none for a meeting's task or a finished attempt. */
  placeToGo(a: TaskAttempt): string | undefined {
    if (a.status !== "active" || a.id.startsWith("meeting:")) return undefined;
    return this.placeText(a.offer.task);
  }

  /** Whether an active game was started and left (SCR-880): it offers Resume. */
  underway(attemptId: string): boolean {
    const a = this.attemptOf(attemptId);
    if (a?.status !== "active") return false;
    return a.game?.progress !== undefined || (a.sudoku?.elapsed ?? 0) > 0;
  }

  /** Active quiz and minigame tasks this NPC gave, for "Start now" in their dialog. */
  startableFrom(npcId: string): TaskAttempt[] {
    return this.activeAttempts().filter(
      (a) =>
        a.offer.source === "npc" &&
        a.offer.npcId === npcId &&
        (a.trivia !== undefined || a.sudoku !== undefined || a.game !== undefined),
    );
  }

  /** Active tasks played at placement `placementId`, the earliest deadline first. */
  tasksAt(placementId: string): TaskAttempt[] {
    return this.activeAttempts()
      .filter(
        (a) =>
          !a.id.startsWith("meeting:") && this.placeOf(a.offer.task)?.placementId === placementId,
      )
      .sort((a, b) => deadlineMinute(a.offer.deadline) - deadlineMinute(b.offer.deadline));
  }

  /**
   * The player uses placement `placementId`: items fetched there are picked up, and the task
   * played there (if any) is the one to open.
   */
  useObject(placementId: string): {
    readonly got: readonly TaskAttempt[];
    readonly kept: readonly KeptItem[];
    readonly task: TaskAttempt | undefined;
  } {
    const before = this.kept.size;
    const got = this.pickUp(placementId);
    return { got, kept: this.keptItems().slice(before), task: this.tasksAt(placementId)[0] };
  }

  // --- Leaving work early (SCR-571) ---

  /** Where today stands on leaving work early; undefined when the day does not offer it. */
  goHome(): GoHome | undefined {
    const { day, minute } = this.today();
    const entry = objectiveDay(this.scenarioRules, day);
    if (!entry?.goHome) return undefined;
    const report = this.dayReport(day);
    const finished = this.finishedTaskIds();
    const waiting = [
      ...(report && !report.passed
        ? [
            ...(report.met < report.need ? report.goals.filter((g) => !g.met) : []),
            ...report.limits.filter((l) => !l.met),
          ].map((g) => (g.target === "Finished" ? g.text : `${g.text} (now ${g.current})`))
        : []),
      ...(entry.goHome.tasks ?? [])
        .filter((id) => !finished.has(id))
        .map((id) => `Finish the task "${this.tasks.get(id)?.title ?? id}"`),
    ];
    // A main task that is also a goal is listed once.
    const once = [...new Set(waiting)];
    const tonight = weekMinute(day, DAY_END);
    const lastDay = (at: number): boolean => at > this.now && at <= tonight;
    const missed = [
      ...this.activeAttempts()
        .filter((a) => lastDay(deadlineMinute(a.offer.deadline)))
        .map((a) => `Unfinished task: ${a.offer.task.title}`),
      ...[...this.offers.values()]
        .filter((o) => o.status === "open" && lastDay(deadlineMinute(o.deadline)))
        .map((o) => `Unanswered offer: ${o.task.title}`),
      ...this.calendar(day)
        .filter((e) => e.state.rsvp === "accepted" && weekMinute(day, e.meeting.start) > this.now)
        .map((e) => `Meeting at ${formatClock(minutesOf(e.meeting.start))}: ${e.meeting.title}`),
      ...(report?.bonus ?? []).filter((b) => !b.met).map((b) => `Bonus goal: ${b.text}`),
    ];
    const ready = once.length === 0 && minute < DAY_END;
    return { ready, auto: entry.goHome.auto === true, waiting: once, missed };
  }

  /** Ends the workday early: time moves to 17:00 as usual. False when leaving early is not offered. */
  leaveForToday(): boolean {
    if (!this.goHome()?.ready) return false;
    this.advance(this.today().day, DAY_END);
    this.changed();
    return true;
  }

  // --- Endings (SCR-572) ---

  /** The ending the run has earned so far; undefined when the world has no endings. */
  ending(): Ending | undefined {
    if (!this.files.endings) return undefined;
    const bank = this.files.taskBank;
    return endingOf(this.files.endings, {
      choices: this.choices,
      finished: this.finishedTaskIds(),
      epicTasks: (id) => bank.tasks.filter((t) => t.epicId === id).map((t) => t.id),
      reputation: this.reputation,
      social: this.social,
      pp: this.pp,
      collections: completeSets(this.files.collectibles, this.record),
    });
  }

  /** The goodbye chat of the ending earned so far; undefined when it has none (SCR-2220). */
  farewell(): Farewell | undefined {
    const said = this.ending()?.farewell;
    const { people, personalities } = this.files.peopleBank;
    const who = people.find((p) => p.id === said?.personId);
    if (!said || !who) return undefined;
    return {
      name: who.name,
      title: who.title,
      look: who.person,
      personality: personalityLook(personalities.find((p) => p.id === who.personalityId)),
      npcId: this.files.setup.npcPlacements.find((c) => c.personId === who.id)?.id,
      lines: said.lines,
    };
  }

  // --- Kept items (SCR-1913) ---

  /** The kept items the player holds, in the order taken. */
  keptItems(): KeptItem[] {
    const all = this.files.setup.keptItems ?? [];
    return [...this.kept].flatMap((id) => all.filter((i) => i.id === id));
  }

  /** The kept items still lying somewhere, each with the placement it is taken from. */
  keptLying(): { readonly item: KeptItem; readonly placementId: string }[] {
    const { objectBindings, keptItems = [] } = this.files.setup;
    return keptItems.flatMap((item) =>
      this.kept.has(item.id)
        ? []
        : objectBindings
            .filter((b) => b.key === item.key)
            .map((b) => ({ item, placementId: b.placementId })),
    );
  }

  /** Takes every kept item lying at placement `placementId`. */
  private takeKept(placementId: string): KeptItem[] {
    const got = this.keptLying().filter((k) => k.placementId === placementId);
    for (const { item } of got) {
      this.kept.add(item.id);
      this.log("picked-up", item.label, item.imageId);
    }
    return got.map((k) => k.item);
  }

  // --- Fetch tasks (SCR-190) ---

  /** Placement ids of the pickups some task of the world names (objects bound to a fetch). */
  pickupIds(): Set<string> {
    const keys = new Set((this.files.setup.keptItems ?? []).map((i) => i.key));
    for (const t of this.tasks.values()) {
      if (t.activity.type === "fetch") keys.add(t.activity.pickupKey);
      else {
        const place = placeKeyOf(t);
        if (place !== undefined) keys.add(place);
      }
    }
    return new Set(
      this.files.setup.objectBindings.filter((b) => keys.has(b.key)).map((b) => b.placementId),
    );
  }

  /** Active fetch attempts whose pickup is placement `placementId` and whose item is not yet carried. */
  private waitingFor(placementId: string): TaskAttempt[] {
    const keys = new Set(
      this.files.setup.objectBindings
        .filter((b) => b.placementId === placementId)
        .map((b) => b.key),
    );
    return this.activeAttempts().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && keys.has(act.pickupKey) && !a.carrying;
    });
  }

  /**
   * The player uses pickup `placementId`: every active fetch task bound to it that is not yet
   * carried now has its item in hand. Returns those attempts (none: nothing to pick up here).
   * Kept items lying here are taken too.
   */
  pickUp(placementId: string): TaskAttempt[] {
    const got = this.waitingFor(placementId).filter((a) => this.canProgress(a));
    for (const a of got) {
      a.carrying = true;
      this.logItem("picked-up", a);
    }
    const kept = this.takeKept(placementId);
    if (got.length > 0 || kept.length > 0) {
      this.changed();
      for (const fn of this.pickedListeners) fn(got, kept);
    }
    return got;
  }

  /** Active fetch attempts whose item the player carries, oldest first. */
  carried(): TaskAttempt[] {
    return this.activeAttempts().filter((a) => a.carrying === true);
  }

  /** The label of what an attempt's fetch task carries ("Handoff notebook"). */
  itemLabel(a: TaskAttempt): string | undefined {
    const act = a.offer.task.activity;
    return act.type === "fetch" ? act.itemLabel : undefined;
  }

  /** The image bank picture of a fetch task's item, when it names one (SCR-1073). */
  itemImage(a: TaskAttempt): string | undefined {
    const act = a.offer.task.activity;
    return act.type === "fetch" ? act.itemImageId : undefined;
  }

  /** Turns in every carried item addressed to `npcId`; returns the finished attempts. */
  turnIn(npcId: string): TaskAttempt[] {
    const keys = new Set(this.personKeyOf(npcId));
    const done = this.carried().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && keys.has(act.recipientKey) && this.canProgress(a);
    });
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    const name = this.files.peopleBank.people.find((p) => p.id === c?.personId)?.name;
    for (const a of done) this.deliverItem(a, name ?? npcId);
    return done;
  }

  /**
   * The player is in `floorId/spaceId`: carried items addressed to that room (a room binding as
   * the recipient) are turned in. Returns the finished attempts.
   */
  enterRoom(floorId: string, spaceId: string): TaskAttempt[] {
    this.playerRoom = { floorId, spaceId };
    this.explore(floorId, spaceId);
    const rooms = new Set(
      this.files.setup.roomBindings
        .filter((b) => b.floorId === floorId && b.spaceId === spaceId)
        .map((b) => b.key),
    );
    if (rooms.size === 0) return [];
    const done = this.carried().filter((a) => {
      const act = a.offer.task.activity;
      return act.type === "fetch" && rooms.has(act.recipientKey) && this.canProgress(a);
    });
    for (const a of done) this.deliverItem(a);
    return done;
  }

  private logItem(action: InventoryEntry["action"], a: TaskAttempt, to?: string): void {
    this.log(action, this.itemLabel(a) ?? "item", this.itemImage(a), a.offer.task.title, to);
  }

  private log(
    action: InventoryEntry["action"],
    item: string,
    imageId?: string,
    task?: string,
    to?: string,
  ): void {
    this.inventory.push({
      action,
      minute: this.now,
      item,
      ...(imageId === undefined ? {} : { imageId }),
      ...(task === undefined ? {} : { task }),
      ...this.playerRoom,
      ...(to === undefined ? {} : { to }),
    });
  }

  /** The task holding an item ends unfinished: the item is gone. */
  protected drop(a: TaskAttempt): void {
    if (!a.carrying) return;
    delete a.carrying;
    this.logItem("dropped", a);
  }

  private deliverItem(a: TaskAttempt, to?: string): void {
    delete a.carrying;
    this.logItem("delivered", a, to);
    this.finish(a, 1, "done");
  }
}
