import { signal } from "@preact/signals";
import type { WorldSummary } from "./analyze";

/**
 * Round-3c (SCR-150): the Play lobby's quick filters and the New / Updated marks.
 */

/**
 * The quick filters (SCR-510): every world, the built-in tutorial worlds, the built-in story
 * ones made to be played, the challenge ones (SCR-1531), or your own (on disk or in this browser).
 */
export type SourceFilter = "all" | "tutorial" | "story" | "challenge" | "user";

/** New players see only the worlds made for them. */
export const DEFAULT_FILTER: SourceFilter = "story";

/**
 * The filter picked last, shared by the Play lobby and the World Inspector so that moving
 * between them, or back from a world, keeps it.
 */
export const worldFilter = signal<SourceFilter>(DEFAULT_FILTER);

/** The filter buttons, in order. */
export const SOURCE_FILTERS: readonly { readonly id: SourceFilter; readonly label: string }[] = [
  { id: "all", label: "All" },
  { id: "tutorial", label: "Tutorial" },
  { id: "story", label: "Story" },
  { id: "challenge", label: "Challenge" },
  { id: "user", label: "User" },
];

/** The rows a filter lets through. */
export function filterRows(
  rows: readonly WorldSummary[],
  filter: SourceFilter,
): readonly WorldSummary[] {
  if (filter === "all") return rows;
  return rows.filter((r) => {
    if (r.source === "user") return filter === "user";
    return filter === r.shelf;
  });
}

/**
 * The built-in story worlds from the lowest total difficulty to the highest, in the places story
 * worlds had; other rows stay where they are.
 */
export function easiestStoryFirst(rows: readonly WorldSummary[]): WorldSummary[] {
  const story = (r: WorldSummary): boolean => r.source === "preset" && r.shelf === "story";
  const ordered = rows
    .filter(story)
    .sort((a, b) => a.difficulty - b.difficulty || a.name.localeCompare(b.name));
  let next = 0;
  return rows.map((r) => (story(r) ? (ordered[next++] ?? r) : r));
}

/** What a list says when its filter lets nothing through. */
export const EMPTY_TEXT: Readonly<Record<SourceFilter, string>> = {
  all: "No worlds yet.",
  tutorial: "No tutorial worlds.",
  story:
    "No story worlds yet: the first one is on the way. Meanwhile, Tutorial shows small " +
    "worlds that try out the game's features, and All shows everything.",
  challenge: "No challenge worlds yet: the first one is on the way.",
  user: "You have no worlds of your own yet. Create one, or copy a built-in one, in the World Inspector.",
};

/** A world never played is "new"; one updated after it was last played is "updated". */
export type WorldBadge = "new" | "updated";

/** A `.world` date or ISO timestamp as milliseconds; a date-only value counts as midnight UTC. */
function stamp(value: string): number {
  return Date.parse(value);
}

/**
 * The badge of a world. `updated` is the `.world` `modified` timestamp (a full ISO time, set when
 * a preset is changed or a world is saved in the editor; an old date-only value counts as
 * midnight UTC); `lastPlayed` is the ISO time its last run started. A change made after the last
 * run started shows "updated", even on the same day.
 */
export function worldBadge(
  updated: string | undefined,
  lastPlayed: string | undefined,
): WorldBadge | undefined {
  if (!lastPlayed) return "new";
  if (!updated) return undefined;
  const u = stamp(updated);
  const p = stamp(lastPlayed);
  if (Number.isNaN(u) || Number.isNaN(p)) return undefined;
  return u > p ? "updated" : undefined;
}

/** The badge of a lobby row. */
export function rowBadge(
  row: WorldSummary,
  lastPlayed: string | undefined,
): WorldBadge | undefined {
  return worldBadge(row.meta.modified, lastPlayed);
}
