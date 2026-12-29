import type { PersonLookInput } from "../core";
import type { NpcRequirement, PersonalityLook, SocialAxis, WorkWeekRun } from "../workweek";

/**
 * The Directory (R): the people of the world the player has met, where they sit, where they are now and
 * what they have for the player. Pure, so the panel and the headless tests share it. It names a
 * floor and room only: whether that floor is locked is never part of it.
 */

/** An NPC as the session draws them; floor and room are live for walkers. */
export interface DirectoryPerson {
  readonly id: string;
  readonly name: string;
  readonly title?: string;
  readonly floorId: string;
  readonly roomId: string;
  readonly moving?: boolean;
  /** How they look, for their picture. */
  readonly look?: PersonLookInput | undefined;
}

/** Where the directory reads its people from. */
export interface PeopleSource {
  readonly people: readonly DirectoryPerson[];
  readonly floorName: (floorId: string) => string;
  /** Walks to an NPC (People Greeter, SCR-1300). */
  readonly walkTo?: (id: string) => void;
  /** Jumps to an NPC (Networker, SCR-1750). */
  readonly teleportTo?: (id: string) => void;
  /** Whether locks leave an NPC's room open to the player; a teleport never passes them. */
  readonly canReach?: (id: string) => boolean;
}

/** One row of the directory. */
export interface DirectoryEntry {
  readonly id: string;
  readonly name: string;
  readonly title: string;
  /** Room number (or name) of their own desk. */
  readonly room: string | undefined;
  /** Floor, and the room when the plan labels it. */
  readonly location: string;
  readonly walking: boolean;
  readonly look: PersonLookInput | undefined;
  /** Whether the player has talked with them (SCR-1770). */
  readonly met: boolean;
  /** Personality type; undefined until the player has seen them (SCR-670). */
  readonly type: PersonalityLook | undefined;
  /** What there is to do with them now, by kind; always at least "Chat". */
  readonly actions: readonly string[];
  /** The actions whose Reputation requirement the player does not meet yet. */
  readonly locked: ReadonlySet<string>;
}

/** "Task offer (Reputation ≥ 20)": the kind, and what it asks for. */
function withRequirement(kind: string, r: NpcRequirement | undefined): string {
  if (!r) return kind;
  const bounds = [
    ...(r.min === undefined ? [] : [`≥ ${String(r.min)}`]),
    ...(r.max === undefined ? [] : [`≤ ${String(r.max)}`]),
  ];
  return bounds.length === 0 ? kind : `${kind} (Reputation ${bounds.join(", ")})`;
}

/** The kinds of things to do with an NPC, never their names (SCR-2492). */
function actionsFor(run: WorkWeekRun, id: string): Pick<DirectoryEntry, "actions" | "locked"> {
  const v = run.view(id);
  const actions: string[] = [];
  const locked = new Set<string>();
  if (!v) return { actions: ["Chat"], locked };
  const needs = run.requirements(id);
  const add = (what: NpcRequirement["what"], kind: string, open: boolean): void => {
    const need = needs.find((r) => r.what === what);
    if (!open && (need?.met ?? true)) return;
    const text = withRequirement(kind, need);
    actions.push(text);
    if (!open) locked.add(text);
  };
  if (v.turnInTasks.length > 0 || v.talkTasks.length > 0 || run.startableFrom(id).length > 0)
    actions.push("Active task");
  add("task", "Task offer", v.offer !== undefined || v.favor !== undefined);
  add("meeting", "Meeting invitation", v.meetingOffer !== undefined);
  add("talk", "Work talk", v.prompt !== undefined);
  if (!run.challenge && run.socialOpen && run.socialCount(id) < run.socialCap)
    actions.push("Social interaction");
  actions.push("Chat");
  return { actions, locked };
}

/**
 * The entries of the people met, sorted by name; with People Greeter, everyone's (SCR-1770).
 */
export function directory(
  run: WorkWeekRun,
  people: readonly DirectoryPerson[],
  floorName: (floorId: string) => string,
): DirectoryEntry[] {
  const all = run.hasPerk("people-greeter");
  return people
    .filter((p) => all || run.hasMet(p.id))
    .map((p) => {
      const here = run.roomLabel(p.floorId, p.roomId);
      return {
        id: p.id,
        name: p.name,
        title: p.title ?? "",
        room: run.roomOf(p.id),
        location: here ? `${floorName(p.floorId)}, ${here}` : floorName(p.floorId),
        walking: p.moving === true,
        look: p.look,
        met: run.hasMet(p.id),
        type: run.knownPersonality(p.id),
        ...actionsFor(run, p.id),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * The entries whose type stands for `axis` (SCR-872); people not met yet and neutral types never
 * match. Without an axis, everyone.
 */
export function filterByCapital(
  entries: readonly DirectoryEntry[],
  axis: SocialAxis | undefined,
): readonly DirectoryEntry[] {
  return axis === undefined
    ? entries
    : entries.filter((e) => e.type?.capitals?.includes(axis) === true);
}

/** The entries whose text holds every word of `query`, ignoring case. */
export function searchDirectory(
  entries: readonly DirectoryEntry[],
  query: string,
): DirectoryEntry[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return entries.filter((e) => {
    const text = [e.name, e.title, e.room ?? "", e.location, e.type?.label ?? "", ...e.actions]
      .join(" ")
      .toLowerCase();
    return words.every((w) => text.includes(w));
  });
}
