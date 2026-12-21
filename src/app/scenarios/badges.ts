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

/**
 * The badge of a scenario. `updated` is the `.scnr` `modified` date (`YYYY-MM-DD`, set when a
 * preset is changed or a scenario is saved in the editor); `lastPlayed` is the ISO time its last
 * run started. A scenario changed on the same day it was played does not count as updated.
 */
export function scenarioBadge(
  updated: string | undefined,
  lastPlayed: string | undefined,
): ScenarioBadge | undefined {
  if (!lastPlayed) return "new";
  if (updated && updated > lastPlayed.slice(0, 10)) return "updated";
  return undefined;
}

/** The badge of a lobby row (floor plans saved in this browser carry none). */
export function rowBadge(
  row: ScenarioSummary,
  lastPlayed: string | undefined,
): ScenarioBadge | undefined {
  return row.source === "saved" ? undefined : scenarioBadge(row.meta.modified, lastPlayed);
}
