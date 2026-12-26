import { type ChallengePath } from "../objectives";
import { collectiblesOf } from "../collectibles";
import { type SocialAward } from "../social";
import { type Unlocked } from "../access";
import { type EpicDefinition, type TaskDefinition } from "../types";
import { onDay } from "../../core";
import { RunReputation } from "./reputation";
import {
  type CollectibleFind,
  type CollectibleSlot,
  type Discovered,
  type MeetingDone,
  type TalkDone,
  type TaskAttempt,
} from "./types";

/**
 * EP for the first time a room is entered, a floor is reached and every room of a floor has been
 * entered (SCR-1075, SCR-1770).
 */
export const DISCOVERY_EP = { room: 1, floor: 5, all: 5 } as const;

/** Rooms explored and collectibles found. */
export abstract class RunExploration extends RunReputation {
  /** Implemented in the items layer. */
  abstract roomLabel(floorId: string, spaceId: string): string | undefined;
  /** Implemented in the perks layer. */
  abstract pathDone(path: ChallengePath): boolean;
  /** Implemented in the perks layer. */
  protected abstract miss(): void;
  /** Implemented in the tasks layer. */
  protected abstract finish(
    a: TaskAttempt,
    quality: number,
    outcome: TaskAttempt["outcome"],
    score?: number,
  ): void;
  /** Implemented in the items layer. */
  protected abstract drop(a: TaskAttempt): void;

  /**
   * Pays the first visit of a room, of a floor and of a floor's last room. The start room and its
   * floor pay nothing.
   */
  protected explore(floorId: string, spaceId: string): void {
    const key = `${floorId}/${spaceId}`;
    if (this.entered.has(key)) return;
    const first = this.entered.size === 0;
    const newFloor = !first && ![...this.entered].some((k) => k.startsWith(`${floorId}/`));
    this.entered.add(key);
    const floorName = this.placeNames.get(floorId);
    if (newFloor) this.payDiscovery("floor", floorId, `floor:${floorId}`, floorName);
    if (!first) this.payDiscovery("room", floorId, `room:${key}`, this.roomLabel(floorId, spaceId));
    const all = this.exploredOn(floorId);
    if (all?.left.length === 0 && this.rooms.get(floorId)?.includes(spaceId))
      this.payDiscovery("all", floorId, `all:${floorId}`, floorName);
    this.changed();
  }

  private payDiscovery(
    kind: Discovered["kind"],
    floorId: string,
    source: string,
    name?: string,
  ): void {
    const ep = DISCOVERY_EP[kind];
    this.earnings.push({ day: this.today().day, ep, pp: 0, source });
    for (const fn of this.discoveredListeners) fn({ kind, floorId, ep, name });
  }

  // --- Collectibles (SCR-1070) ---

  /** Brings in what earlier runs of the world found. */
  loadRecord(ids: Iterable<string>): void {
    for (const id of ids) this.record.add(id);
    this.changed();
  }

  /**
   * True while the collectible is not lying in the office: picked up in this run, or the reward of
   * a Challenge path that is not done yet (SCR-1672).
   */
  collected(id: string): boolean {
    return this.picked.has(id) || this.sealed(id);
  }

  private sealed(id: string): boolean {
    const path = this.challenge?.paths.find((p) => p.collectible === id);
    return path !== undefined && !this.pathDone(path);
  }

  /** Every set with its places, for the inventory. */
  collections(): { id: string; name: string; slots: CollectibleSlot[] }[] {
    return (this.files.collectibles?.sets ?? []).map((s) => ({
      id: s.id,
      name: s.name,
      slots: s.items.map((item) => ({
        item,
        here: this.picked.has(item.id),
        found: this.record.has(item.id) || this.picked.has(item.id),
      })),
    }));
  }

  /** Picks up collectible `id`; undefined for none such or one already picked up in this run. */
  takeCollectible(id: string): CollectibleFind | undefined {
    const item = collectiblesOf(this.files.collectibles).find((c) => c.id === id);
    // Nothing is found once auto play has been on (SCR-1783).
    if (!item || this.collected(id) || (this.autoplayed && !this.cheats.has("auto")))
      return undefined;
    const first = !this.record.has(id);
    this.picked.add(id);
    this.record.add(id);
    if (first) for (const fn of this.foundListeners) fn(id);
    this.changed();
    return this.findOf(id, first);
  }

  /** What the popup of a picked up collectible shows. */
  findOf(id: string, first: boolean): CollectibleFind | undefined {
    for (const s of this.files.collectibles?.sets ?? []) {
      const item = s.items.find((c) => c.id === id);
      if (!item) continue;
      const got = s.items.filter((c) => this.record.has(c.id)).length;
      return { item, set: s.name, first, got, total: s.items.length };
    }
    return undefined;
  }

  /** Calls `fn` when a work conversation is answered (it earned EP); returns the unsubscribe. */
  onTalkDone(fn: (t: TalkDone) => void): () => void {
    this.talkListeners.add(fn);
    return () => this.talkListeners.delete(fn);
  }

  /** Calls `fn` with the Reputation change of each answered meeting question. */
  onMeetingAnswer(fn: (change: number) => void): () => void {
    this.meetingAnswerListeners.add(fn);
    return () => this.meetingAnswerListeners.delete(fn);
  }

  /** Calls `fn` when the player finishes or leaves a meeting; returns the unsubscribe. */
  onMeetingDone(fn: (d: MeetingDone) => void): () => void {
    this.meetingDoneListeners.add(fn);
    return () => this.meetingDoneListeners.delete(fn);
  }

  /** Calls `fn` for every social capital award; returns the unsubscribe. */
  onSocialAward(fn: (a: SocialAward) => void): () => void {
    this.socialListeners.add(fn);
    return () => this.socialListeners.delete(fn);
  }

  /** Calls `fn` when doors or floors unlock (by time or as a reward); returns the unsubscribe. */
  onUnlocked(fn: (u: Unlocked) => void): () => void {
    this.unlockListeners.add(fn);
    return () => this.unlockListeners.delete(fn);
  }

  /** Calls `fn` when finishing a task meets the last requirement of another. */
  onTaskOpened(fn: (t: TaskDefinition) => void): () => void {
    this.openedListeners.add(fn);
    return () => this.openedListeners.delete(fn);
  }

  protected announceOpened(done: TaskDefinition): void {
    for (const t of this.files.taskBank.tasks) {
      if (!t.requires?.includes(done.id) || this.missingRequirements(t).length > 0) continue;
      if ([...this.attempts.values()].some((a) => a.offer.task.id === t.id)) continue;
      // Only the first time: a repeat of `done` opens nothing new.
      const times = [...this.attempts.values()].filter(
        (a) => a.status === "completed" && a.offer.task.id === done.id,
      ).length;
      if (times === 1) for (const fn of this.openedListeners) fn(t);
    }
  }

  /** Calls `fn` when the last task of an epic is finished; returns the unsubscribe. */
  onEpicCompleted(fn: (e: EpicDefinition) => void): () => void {
    this.epicListeners.add(fn);
    return () => this.epicListeners.delete(fn);
  }

  // ---- Task chains and epics (SCR-240 to SCR-242) -----------------------------------------

  protected finishedTaskIds(): Set<string> {
    return new Set(
      [...this.attempts.values()]
        .filter((a) => a.status === "completed")
        .map((a) => a.offer.task.id),
    );
  }

  /** Titles of the tasks `task` requires that are not finished yet; empty when it can be taken. */
  missingRequirements(task: TaskDefinition): string[] {
    if (!task.requires) return [];
    const done = this.finishedTaskIds();
    return task.requires.filter((id) => !done.has(id)).map((id) => this.tasks.get(id)?.title ?? id);
  }

  protected personName(npcId: string): string {
    const c = this.files.setup.npcPlacements.find((x) => x.id === npcId);
    return this.files.peopleBank.people.find((p) => p.id === c?.personId)?.name ?? npcId;
  }

  /**
   * A Challenge's Abandon: each question left is a miss, and the task still counts as answered, so
   * that its room can be finished (SCR-1630).
   */
  protected giveUp(a: TaskAttempt): void {
    let right = 0;
    for (const q of a.trivia?.questions ?? []) {
      const given = a.trivia?.answers[q.id];
      if (given === q.correctChoiceId) right += 1;
      if (!a.trivia || given !== undefined) continue;
      a.trivia.answers[q.id] = "";
      this.miss();
    }
    if (!a.trivia) this.miss();
    this.drop(a);
    this.finish(a, a.trivia ? right / a.trivia.questions.length : 0, "failed");
  }

  /** True once picture `id` has been looked at. */
  pictureSeen(id: string): boolean {
    return this.seenPictures.has(id);
  }

  /** What a picture's popup shows, or undefined when it has none or is not there today. */
  picture(id: string): { title: string; text: string; imageId: string } | undefined {
    const p = this.files.pictures?.pictures.find((x) => x.id === id);
    if (!p?.popup || !onDay(p.days, this.today().day)) return undefined;
    const label = this.files.imageBank?.images.find((i) => i.id === p.imageId)?.label ?? "Picture";
    return { title: p.popup.title ?? label, text: p.popup.text, imageId: p.imageId };
  }

  /** The player looks at picture `id`; returns what it shows, or undefined for no such popup. */
  viewPicture(id: string): ReturnType<RunExploration["picture"]> {
    const view = this.picture(id);
    if (view && !this.seenPictures.has(id)) {
      this.seenPictures.add(id);
      this.changed();
    }
    return view;
  }
}
