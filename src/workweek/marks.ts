import type { WorkWeekRun } from "./run";

/**
 * The quest mark over an NPC, item or room (SCR-560): "!" something new to get there, "flag" (drawn
 * as a flag) an objective or goal of the player's is done there, "i" something to read that gives no task
 * (SCR-1650). No mark: nothing to do there now.
 */
export type QuestMark = "!" | "flag" | "i";

/** The id under which a room that is a goal (a delivery, a meeting) is marked. */
export function roomMarkId(floorId: string, spaceId: string): string {
  return `room:${floorId}/${spaceId}`;
}

/**
 * An NPC's mark: "flag" while an active task ends with them (a talk, a delivery), else "!"
 * while they offer a task, a meeting or a work talk.
 */
export function npcMark(run: WorkWeekRun, npcId: string): Exclude<QuestMark, "i"> | undefined {
  const v = run.view(npcId);
  if (!v) return undefined;
  if (v.talkTasks.length > 0 || v.turnInTasks.length > 0) return "flag";
  return v.badge === "ambient" ? undefined : "!";
}

/**
 * The marks over items and rooms, by id: a pickup whose item is still to be fetched, a room a
 * carried item goes to, the room of a meeting that can be joined now, and an "i" on each picture
 * with a popup that is there today and has not been read (SCR-550, SCR-1650).
 */
export function itemMarks(run: WorkWeekRun): Map<string, QuestMark> {
  const marks = new Map<string, QuestMark>();
  const { objectBindings, roomBindings } = run.files.setup;
  const markRooms = (key: string): void => {
    for (const r of roomBindings)
      if (r.key === key) marks.set(roomMarkId(r.floorId, r.spaceId), "flag");
  };
  for (const a of run.activeAttempts()) {
    const act = a.offer.task.activity;
    if (run.placeToGo(a) !== undefined) {
      const place = run.placeOf(a.offer.task);
      if (place) marks.set(place.placementId, "flag");
    }
    if (act.type !== "fetch") continue;
    if (a.carrying) markRooms(act.recipientKey);
    else
      for (const b of objectBindings) if (b.key === act.pickupKey) marks.set(b.placementId, "flag");
  }
  for (const m of run.calendar()) {
    if (run.canJoin(m.meeting.id))
      marks.set(roomMarkId(m.meeting.floorId, m.meeting.spaceId), "flag");
  }
  addKeptMarks(run, marks);
  addPictureMarks(run, marks);
  addObjectMarks(run, marks);
  // A trophy that can be taken (SCR-1670).
  for (const p of run.challenge?.paths ?? [])
    if (run.trophyReady(p.trophy)) marks.set(p.trophy, "!");
  return marks;
}

/** "!" on something to take and keep (SCR-1913); a goal there keeps its "flag". */
function addKeptMarks(run: WorkWeekRun, marks: Map<string, QuestMark>): void {
  for (const k of run.keptLying()) if (!marks.has(k.placementId)) marks.set(k.placementId, "!");
}

/** "i" on an unread picture that is there today; one that is already a goal keeps its "flag". */
function addPictureMarks(run: WorkWeekRun, marks: Map<string, QuestMark>): void {
  for (const p of run.files.pictures?.pictures ?? [])
    if (run.picture(p.id) && !run.pictureSeen(p.id) && !marks.has(p.id)) marks.set(p.id, "i");
}

/** An object's game not yet started is something new; a started one is still to be done. */
function addObjectMarks(run: WorkWeekRun, marks: Map<string, QuestMark>): void {
  for (const t of run.files.setup.objectTasks ?? []) {
    const o = run.objectOffer(t.placementId);
    if (!o || marks.has(t.placementId)) continue;
    if (o.fresh) marks.set(t.placementId, "!");
    else if (o.game?.status === "active") marks.set(t.placementId, "flag");
  }
}
