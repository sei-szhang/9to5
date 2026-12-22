import { signal } from "@preact/signals";
import type { ScenarioSummary } from "./analyze";

/**
 * Round-3c (SCR-150): the Play lobby's quick filters and the New / Updated marks.
 */

/**
 * The quick filters (SCR-510): every scenario, the built-in test scenarios, the built-in premade
 * ones made to be played, or your own (on disk or in this browser).
 */
export type SourceFilter = "all" | "test" | "premade" | "user";

/** New players see only the scenarios made for them. */
export const DEFAULT_FILTER: SourceFilter = "premade";

/**
 * The filter picked last, shared by the Play lobby and the Scenario Inspector so that moving
 * between them, or back from a scenario, keeps it.
 */
export const scenarioFilter = signal<SourceFilter>(DEFAULT_FILTER);

/** The filter buttons, in order. */
export const SOURCE_FILTERS: readonly { readonly id: SourceFilter; readonly label: string }[] = [
  { id: "all", label: "All" },
  { id: "test", label: "Test" },
  { id: "premade", label: "Premade" },
  { id: "user", label: "User" },
];

/** The rows a filter lets through. */
export function filterRows(
  rows: readonly ScenarioSummary[],
  filter: SourceFilter,
): readonly ScenarioSummary[] {
  if (filter === "all") return rows;
  return rows.filter((r) => {
    if (r.source === "user") return filter === "user";
    return filter === (r.premade ? "premade" : "test");
  });
}

/** What a list says when its filter lets nothing through. */
export const EMPTY_TEXT: Readonly<Record<SourceFilter, string>> = {
  all: "No scenarios yet.",
  test: "No test scenarios.",
  premade:
    "No premade scenarios yet: the first one is on the way. Meanwhile, Test shows small " +
    "scenarios that try out the game's features, and All shows everything.",
  user: "You have no scenarios of your own yet. Create one, or copy a built-in one, in the Scenario Inspector.",
};

/** A scenario never played is "new"; one updated after it was last played is "updated". */
export type ScenarioBadge = "new" | "updated";

/** A `.scnr` date or ISO timestamp as milliseconds; a date-only value counts as midnight UTC. */
function stamp(value: string): number {
  return Date.parse(value);
}

/**
 * The badge of a scenario. `updated` is the `.scnr` `modified` timestamp (a full ISO time, set when
 * a preset is changed or a scenario is saved in the editor; an old date-only value counts as
 * midnight UTC); `lastPlayed` is the ISO time its last run started. A change made after the last
 * run started shows "updated", even on the same day.
 */
export function scenarioBadge(
  updated: string | undefined,
  lastPlayed: string | undefined,
): ScenarioBadge | undefined {
  if (!lastPlayed) return "new";
  if (!updated) return undefined;
  const u = stamp(updated);
  const p = stamp(lastPlayed);
  if (Number.isNaN(u) || Number.isNaN(p)) return undefined;
  return u > p ? "updated" : undefined;
}

/** The badge of a lobby row. */
export function rowBadge(
  row: ScenarioSummary,
  lastPlayed: string | undefined,
): ScenarioBadge | undefined {
  return scenarioBadge(row.meta.modified, lastPlayed);
}
