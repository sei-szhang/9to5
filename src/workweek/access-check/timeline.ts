/** What each task and talk needs, and when each lock opens in a week played in order. */
import type {
  TaskDefinition,
  WorldFiles,
  MeetingCandidate,
  DialoguePrompt,
  AccessConfig,
  DayTime,
} from "../types";
import { node, NEVER, type Edge, arrivals } from "./reach";
import { weekMinute, deadlineMinute } from "../time";
import { walkRooms } from "../walk-route";
import { pinnedPromptIds, workPromptsFor } from "../personality";

/** When a lock opens, by door or room id. */
export type Opens = (id: string) => number;

/** Something the player must get to: any of `rooms`, by week minute `by`. */
export interface Need {
  readonly file: string;
  readonly id: string;
  /** "The meeting room", "The pickup of task …". */
  readonly what: string;
  readonly rooms: readonly string[];
  /** Doors that must be open as well: the player is put in front of a meeting's entrance. */
  readonly doors?: readonly string[];
  readonly by: number;
}

/** One offer of a task: when and where the player can take it, and until when it can be done. */
interface TaskOffer {
  readonly id: string;
  readonly file: string;
  readonly task: TaskDefinition;
  readonly from: number;
  readonly by: number;
  /** The NPC who offers it, or its meeting; none for a mail offer. */
  readonly offeredIn: Need | undefined;
  readonly inMeeting?: boolean;
}

/** The meetings the days may draw, as something to reach while they can be joined. */
export function meetingsOf(
  files: WorldFiles,
): { need: Need; candidate: MeetingCandidate; end: number }[] {
  return files.playerSchedule.days.flatMap((d) =>
    d.meetingCandidates.flatMap((candidate) => {
      const room = files.setup.roomBindings.find((r) => r.key === candidate.roomKey);
      if (!room) return [];
      const need: Need = {
        file: files.setup.files.playerSchedule,
        id: candidate.id,
        what: "The meeting room",
        rooms: [node(room)],
        doors: [room.entranceConnectionId],
        by: weekMinute(d.day, candidate.start) + files.rules.meeting.joinCutoffMinutes,
      };
      return [{ need, candidate, end: weekMinute(d.day, candidate.end) }];
    }),
  );
}

/** The rooms an NPC can be found in. */
export function roomsOf(files: WorldFiles, npcId: string): string[] {
  const c = files.setup.npcPlacements.find((x) => x.id === npcId);
  if (!c) return [];
  const walked = c.walk ? walkRooms(c.walk, c.floorId) : [];
  return [{ floorId: c.floorId, spaceId: c.spaceId }, ...walked].map(node);
}

/** Every offer of the week: mail, NPCs and the tasks of meetings. */
export function offersOf(files: WorldFiles): TaskOffer[] {
  const tasks = new Map(files.taskBank.tasks.map((t) => [t.id, t]));
  const out: TaskOffer[] = [];
  const add = (o: Omit<TaskOffer, "task">, taskId: string): void => {
    const task = tasks.get(taskId);
    if (task) out.push({ ...o, task });
  };
  for (const d of files.playerSchedule.days)
    for (const e of d.emails)
      for (const o of e.offers ?? [])
        add(
          {
            id: o.id,
            file: files.setup.files.playerSchedule,
            from: weekMinute(d.day, e.at),
            by: deadlineMinute(o.deadline),
            offeredIn: undefined,
          },
          o.taskId,
        );
  for (const c of files.setup.npcPlacements)
    for (const d of c.days) {
      if (d.offer?.type !== "task") continue;
      const id = `${c.id}/${d.day}`;
      const file = files.setup.files.setup;
      const by = deadlineMinute(d.offer.deadline);
      const offeredIn: Need = {
        file,
        id,
        what: `The NPC who offers task "${d.offer.taskId}"`,
        rooms: roomsOf(files, c.id),
        // The offer is only there on its own day.
        by: Math.min(by, weekMinute(d.day, "17:00")),
      };
      add({ id, file, from: weekMinute(d.day, "09:00"), by, offeredIn }, d.offer.taskId);
    }
  for (const { need, candidate, end } of meetingsOf(files)) {
    const from = need.by - files.rules.meeting.joinCutoffMinutes;
    const meeting = files.scheduleBank.meetings.find((m) => m.id === candidate.meetingId);
    for (const taskId of meeting?.taskIds ?? [])
      add(
        { id: need.id, file: need.file, from, by: end, offeredIn: need, inMeeting: true },
        taskId,
      );
  }
  return out;
}

/** A chance to answer a question whose best outcome unlocks something (SCR-331). */
interface TalkOffer {
  readonly from: number;
  readonly at: Need;
  readonly unlock: readonly string[];
}

/** Every question of the week that may unlock something: work talks and meeting questions. */
function talksOf(files: WorldFiles): TalkOffer[] {
  const meetingPrompts = new Set(files.scheduleBank.meetings.flatMap((m) => m.promptIds ?? []));
  const unlocks = (prompts: readonly DialoguePrompt[]): string[] =>
    prompts.flatMap((p) => p.choices.flatMap((c) => c.reward.unlock ?? []));
  const pinned = pinnedPromptIds(files.setup.npcPlacements);
  const out: TalkOffer[] = [];
  for (const c of files.setup.npcPlacements) {
    const person = files.peopleBank.people.find((p) => p.id === c.personId);
    const drawn = workPromptsFor(
      files.questionBank.reputation.filter((p) => !meetingPrompts.has(p.id)),
      person,
    ).filter((p) => !pinned.has(p.id));
    for (const d of c.days) {
      if (d.offer?.type !== "conversation") continue;
      const named = d.offer.promptId;
      const unlock = unlocks(
        named === undefined ? drawn : files.questionBank.reputation.filter((p) => p.id === named),
      );
      const at: Need = {
        file: files.setup.files.setup,
        id: `${c.id}/${d.day}`,
        what: "The NPC",
        rooms: roomsOf(files, c.id),
        by: weekMinute(d.day, "17:00"),
      };
      out.push({ from: weekMinute(d.day, "09:00"), at, unlock });
    }
  }
  for (const { need, candidate } of meetingsOf(files)) {
    const meeting = files.scheduleBank.meetings.find((m) => m.id === candidate.meetingId);
    const unlock = unlocks(
      files.questionBank.reputation.filter((p) => meeting?.promptIds?.includes(p.id) === true),
    );
    out.push({ from: need.by - files.rules.meeting.joinCutoffMinutes, at: need, unlock });
  }
  return out.filter((t) => t.unlock.length > 0);
}

/** The places a task sends the player to, in order. */
export function needsOf(files: WorldFiles, o: TaskOffer): Need[] {
  const a = o.task.activity;
  const need = (what: string, rooms: readonly string[]): Need => ({
    file: o.file,
    id: o.id,
    what: `${what} of task "${o.task.id}"`,
    rooms,
    by: o.by,
  });
  const person = (key: string): string[] => {
    const b = files.setup.personBindings.find((x) => x.key === key);
    return b ? roomsOf(files, b.npcId) : [];
  };
  if (a.type === "talk") return [need("The NPC", person(a.personKey))];
  const object = (key: string): string[] => {
    const id = files.setup.objectBindings.find((b) => b.key === key)?.placementId;
    return files.furnishingLayout.placements.filter((p) => p.id === id).map(node);
  };
  if (a.type !== "fetch") {
    // A task played at a place (SCR-570) is only finished there; a meeting's task is not.
    if (a.placeKey === undefined || o.inMeeting) return [];
    return [need("The place", object(a.placeKey))];
  }
  const pickup = object(a.pickupKey);
  const room = files.setup.roomBindings.filter((b) => b.key === a.recipientKey).map(node);
  return [need("The pickup", pickup), need("The recipient", [...person(a.recipientKey), ...room])];
}

/** When the player can first be where `n` asks, with the doors it names open. */
export function arrival(
  e: ReadonlyMap<string, number>,
  opens: (id: string) => number,
  n: Need,
): number {
  const inRoom = Math.min(NEVER, ...n.rooms.map((r) => e.get(r) ?? NEVER));
  return Math.max(inRoom, ...(n.doors ?? []).map(opens));
}

/** When each lock opens by itself; never for those only a task opens. */
function timedOpenings(config: AccessConfig | undefined): Map<string, number> {
  const opens = new Map<string, number>();
  const at = (d: DayTime | undefined): number => (d ? deadlineMinute(d) : NEVER);
  for (const d of config?.doors ?? [])
    if (d.access === "locked") opens.set(d.connectionId, at(d.unlocksAt));
  for (const f of config?.floors ?? []) if (!f.accessible) opens.set(f.floorId, at(f.unlocksAt));
  return opens;
}

/** The doors that open when each task is accepted (SCR-1010). */
function acceptDoors(config: AccessConfig | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const d of config?.doors ?? [])
    if (d.access === "locked" && d.unlocksOnAccept !== undefined)
      out.set(d.unlocksOnAccept, [...(out.get(d.unlocksOnAccept) ?? []), d.connectionId]);
  return out;
}

/** When the player can first take `o` and first finish it; undefined for what is out of reach. */
function playOffer(
  files: WorldFiles,
  o: TaskOffer,
  e: ReadonlyMap<string, number>,
  open: Opens,
  finished: ReadonlyMap<string, number>,
): { readonly taken: number | undefined; readonly done: number | undefined } {
  const ready = Math.max(o.from, ...(o.task.requires ?? []).map((r) => finished.get(r) ?? NEVER));
  const taken = o.offeredIn ? Math.max(ready, arrival(e, open, o.offeredIn)) : ready;
  if (o.offeredIn && taken >= o.offeredIn.by) return { taken: undefined, done: undefined };
  const done = Math.max(taken, ...needsOf(files, o).map((n) => arrival(e, open, n)));
  return {
    taken: taken < o.by ? taken : undefined,
    done: done < o.by ? done : undefined,
  };
}

/** The talks and epics that can unlock something; none when rewards do not count. */
function earners(files: WorldFiles, rewards: boolean) {
  return rewards
    ? { talks: talksOf(files), epics: files.taskBank.epics ?? [] }
    : { talks: [], epics: [] };
}

/** Moves the opening of `ids` up to `when`; true when any got earlier. */
function openEarlier(
  opens: Map<string, number>,
  ids: readonly string[] | undefined,
  when: number,
): boolean {
  const earlier = (ids ?? []).filter((id) => when < (opens.get(id) ?? 0));
  for (const id of earlier) opens.set(id, when);
  return earlier.length > 0;
}

/** When the last task of an epic can first be finished. */
function epicDone(
  files: WorldFiles,
  epicId: string,
  finished: ReadonlyMap<string, number>,
): number {
  const tasks = files.taskBank.tasks.filter((t) => t.epicId === epicId);
  return Math.max(...tasks.map((t) => finished.get(t.id) ?? NEVER));
}

/**
 * When each lock opens at the earliest, starting in `start`: at its time, when the player can
 * first accept the task it waits for, or when they can first get the best result of a task, an epic
 * or a question that unlocks it; and when each task can first be finished, after the tasks it
 * requires (SCR-241). Repeats until nothing gets earlier, so a task whose place is behind its own
 * lock never opens it.
 */
export function timeline(
  files: WorldFiles,
  config: AccessConfig | undefined,
  graph: ReadonlyMap<string, readonly Edge[]>,
  start: string,
  /** False: only what opens without the player earning it, by time or by accepting a task. */
  rewards = true,
): { readonly opens: Map<string, number>; readonly finished: Map<string, number> } {
  const opens = timedOpenings(config);
  const offers = offersOf(files);
  const { talks, epics } = earners(files, rewards);
  const finished = new Map<string, number>();
  const onAccept = acceptDoors(config);
  for (let changed = true; changed;) {
    changed = false;
    const open = (id: string): number => opens.get(id) ?? 0;
    const e = arrivals(graph, start, open);
    const unlock = (ids: readonly string[] | undefined, when: number): void => {
      if (openEarlier(opens, ids, when)) changed = true;
    };
    for (const o of offers) {
      const { taken, done } = playOffer(files, o, e, open, finished);
      if (taken !== undefined && !o.inMeeting) unlock(onAccept.get(o.task.id), taken);
      if (done === undefined) continue;
      if (done < (finished.get(o.task.id) ?? NEVER)) {
        finished.set(o.task.id, done);
        changed = true;
      }
      if (rewards) unlock(o.task.reward.unlock, done);
    }
    for (const t of talks) {
      const when = Math.max(t.from, arrival(e, open, t.at));
      if (when < t.at.by) unlock(t.unlock, when);
    }
    for (const epic of epics) unlock(epic.reward?.unlock, epicDone(files, epic.id, finished));
  }
  return { opens, finished };
}
