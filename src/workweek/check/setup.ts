import { dayCount, type NpcPlacement, type Setup, type WorldFiles } from "../types";
import { polygonContains } from "../../core";
import { minutesOf, weekMinute } from "../time";
import { greetingPoolsFor } from "../personality";
import { walkRooms } from "../walk-route";
import {
  DAY_END,
  DAY_START,
  deadline,
  duplicates,
  gate,
  key,
  space,
  type Out,
  type PlanIndex,
  weekdays,
} from "./shared";
import { checkMeetingOffer } from "./schedule";
import { checkMinigameText, checkObjectTasks } from "./tasks";

/** Problems of the setup file. */
export function checkSetup(f: WorldFiles, plan: PlanIndex, out: Out): void {
  const s = f.setup;
  const file = f.setup.files.setup;
  if (plan.buildingId !== s.buildingId) {
    out.push({
      file,
      id: s.buildingId,
      message: "The setup's building id differs from the plan's.",
    });
  }
  const people = new Set(f.peopleBank.people.map((p) => p.id));
  const ambient = new Set(
    f.dialogueBank.linePools.filter((p) => p.use === "ambient").map((p) => p.id),
  );
  const tasks = new Set(f.taskBank.tasks.map((t) => t.id));
  const placements = new Set(f.furnishingLayout.placements.map((p) => p.id));
  duplicates(
    file,
    s.npcPlacements.map((c) => c.id),
    "NPC",
    out,
  );
  for (const c of s.npcPlacements) {
    if (!people.has(c.personId))
      out.push({ file, id: c.id, message: `Unknown person "${c.personId}".` });
    if (!ambient.has(c.ambientPoolId)) {
      out.push({ file, id: c.id, message: `Unknown ambient pool "${c.ambientPoolId}".` });
    }
    const poly = space(plan, file, c.id, c.floorId, c.spaceId, out);
    if (poly && !polygonContains(poly, c.at)) {
      out.push({ file, id: c.id, message: "The NPC stands outside their space." });
    }
    weekdays(file, c.id, c.days, dayCount(f), out);
    if (c.greets) checkGreeter(f, c, out);
    if (c.walk || c.wander) checkWalk(file, plan, c, s.personBindings, out);
    for (const d of c.days) {
      if (d.meetingOffer) checkMeetingOffer(f, c.id, d.day, d.meetingOffer, out);
      const o = d.offer;
      if (!o) continue;
      gate(file, c.id, o.reputation, out);
      if (o.type !== "task") continue;
      if (!tasks.has(o.taskId))
        out.push({ file, id: c.id, message: `Unknown task "${o.taskId}".` });
      deadline(
        file,
        `${c.id}/${d.day}`,
        o.deadline,
        weekMinute(d.day, DAY_START),
        dayCount(f),
        out,
      );
    }
  }
  checkNamedPrompts(f, out);
  checkBindings(f, plan, placements, out);
  checkObjectTasks(f, placements, out);
  checkMinigameText(f, out);
}

/** Every work talk that names its prompt (SCR-710); a prompt is named at most once. */
function checkNamedPrompts(f: WorldFiles, out: Out): void {
  const named: string[] = [];
  for (const c of f.setup.npcPlacements)
    for (const { day, offer } of c.days) {
      if (offer?.type !== "conversation" || offer.promptId === undefined) continue;
      checkNamedPrompt(f, c, day, offer.promptId, out);
      named.push(offer.promptId);
    }
  duplicates(f.setup.files.setup, named, "work talk prompt", out);
}

/** A work talk that names its prompt needs one this NPC can ask. */
function checkNamedPrompt(
  f: WorldFiles,
  c: NpcPlacement,
  day: string,
  promptId: string,
  out: Out,
): void {
  const id = `${c.id}/${day}`;
  const file = f.setup.files.setup;
  const prompt = f.questionBank.reputation.find((p) => p.id === promptId);
  if (!prompt) {
    out.push({ file, id, message: `Unknown work talk prompt "${promptId}".` });
    return;
  }
  const person = f.peopleBank.people.find((p) => p.id === c.personId);
  const theirs =
    prompt.personId === undefined
      ? prompt.personalityId === person?.personalityId
      : prompt.personId === c.personId;
  if (person && !theirs)
    out.push({ file, id, message: `Prompt "${promptId}" belongs to someone else.` });
  if (f.scheduleBank.meetings.some((m) => m.promptIds?.includes(promptId)))
    out.push({ file, id, message: `Prompt "${promptId}" is a meeting question.` });
}

/** A greeting NPC (SCR-170) needs a greeting pool for their personality. */
function checkGreeter(f: WorldFiles, c: NpcPlacement, out: Out): void {
  const person = f.peopleBank.people.find((p) => p.id === c.personId);
  if (!person) return;
  const has = greetingPoolsFor(f.dialogueBank, person).some((p) => p.lines.length > 0);
  if (!has) {
    out.push({
      file: f.setup.files.setup,
      id: `${c.id}/greets`,
      message: `No greeting pool for personality "${person.personalityId}".`,
    });
  }
}

/**
 * A walking NPC (SCR-110): rooms on their own floor, sensible times, and no task that sends
 * the player to them (a bound person must be found where the setup puts them).
 */
function checkWalk(
  file: string,
  plan: PlanIndex,
  c: NpcPlacement,
  bindings: Setup["personBindings"],
  out: Out,
): void {
  const walk = c.walk;
  if (walk && c.wander)
    out.push({
      file,
      id: c.id,
      message: "'wander' is for an NPC who stays in their room; remove it or 'walk'.",
    });
  if (!walk) return;
  const id = `${c.id}/walk`;
  const rooms = walkRooms(walk, c.floorId);
  for (const r of rooms) space(plan, file, id, r.floorId, r.spaceId, out);
  const own = rooms.every((r) => r.floorId === c.floorId && r.spaceId === c.spaceId);
  if (walk.where.type === "random" && own)
    out.push({ file, id, message: "A random walk needs a room other than the NPC's own." });
  const when = walk.when;
  if (when.type === "random" && when.everyMinutes.min > when.everyMinutes.max)
    out.push({ file, id, message: "everyMinutes.min is larger than everyMinutes.max." });
  if (when.type === "scheduled") {
    for (const t of when.times) {
      const m = minutesOf(t);
      if (!(m >= minutesOf(DAY_START) && m < minutesOf(DAY_END)))
        out.push({ file, id, message: `Walk time ${t} is outside the workday (09:00–16:59).` });
    }
  }
  for (const b of bindings)
    if (b.npcId === c.id)
      out.push({
        file,
        id,
        message: `Binding "${b.key}" sends the player to this NPC, so they must not walk.`,
      });
}

/** Kept items (SCR-1913): unique ids, an object binding to lie at, a picture of the bank. */
function checkKeptItems(f: WorldFiles, out: Out): void {
  const file = f.setup.files.setup;
  const items = f.setup.keptItems ?? [];
  const keys = new Set(f.setup.objectBindings.map((b) => b.key));
  const images = new Set((f.imageBank?.images ?? []).map((i) => i.id));
  duplicates(
    file,
    items.map((i) => i.id),
    "kept item id",
    out,
  );
  for (const i of items) {
    if (!keys.has(i.key))
      out.push({ file, id: i.id, message: `Unknown object binding "${i.key}".` });
    if (i.imageId !== undefined && !images.has(i.imageId))
      out.push({ file, id: i.id, message: `Unknown image "${i.imageId}".` });
  }
}

function checkBindings(f: WorldFiles, plan: PlanIndex, placements: Set<string>, out: Out): void {
  const s = f.setup;
  const file = f.setup.files.setup;
  const npcs = new Set(s.npcPlacements.map((c) => c.id));
  duplicates(
    file,
    [...s.roomBindings, ...s.personBindings, ...s.objectBindings].map((b) => b.key),
    "binding key",
    out,
  );
  for (const r of s.roomBindings) {
    if (!space(plan, file, r.key, r.floorId, r.spaceId, out)) continue;
    const ends = plan.connections.get(key(r.floorId, r.entranceConnectionId));
    if (!ends)
      out.push({ file, id: r.key, message: `Unknown connection "${r.entranceConnectionId}".` });
    else if (!ends.includes(r.spaceId)) {
      out.push({ file, id: r.key, message: "The entrance does not connect to the room." });
    }
  }
  for (const p of s.personBindings)
    if (!npcs.has(p.npcId)) {
      out.push({ file, id: p.key, message: `Unknown NPC "${p.npcId}".` });
    }
  for (const o of s.objectBindings)
    if (!placements.has(o.placementId)) {
      out.push({ file, id: o.key, message: `Unknown placement "${o.placementId}".` });
    }
  checkKeptItems(f, out);
}
