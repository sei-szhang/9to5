import type { ScenarioSummary } from "./analyze";

/**
 * Round-3c (SCR-150): the Play lobby's quick filters and the New / Updated marks.
 */

/** The quick filters: every scenario, the presets built in, or your own (including browser-saved). */
export type SourceFilter = "all" | "preset" | "user";

/** The filter buttons, in order. */
export const SOURCE_FILTERS: readonly { readonly id: SourceFilter; readonly label: string }[] = [
  { id: "all", label: "All" },
  { id: "preset", label: "Preset" },
  { id: "user", label: "User" },
];

/** The rows a filter lets through. */
export function filterRows(
  rows: readonly ScenarioSummary[],
  filter: SourceFilter,
): readonly ScenarioSummary[] {
  if (filter === "all") return rows;
  return rows.filter((r) => (filter === "preset") === (r.source === "preset"));
}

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

/** The badge of a lobby row (floor plans saved in this browser carry none). */
export function rowBadge(
  row: ScenarioSummary,
  lastPlayed: string | undefined,
): ScenarioBadge | undefined {
  return row.source === "saved" ? undefined : scenarioBadge(row.meta.modified, lastPlayed);
}
