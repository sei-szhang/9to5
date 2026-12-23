import type { JSX } from "preact";
import "./scenarios.css";
import type { CountGroup, ScenarioSource, ScenarioSummary } from "./analyze";

/** Labels of the scenario sources. */
export const SOURCE_LABEL: Readonly<Record<ScenarioSource, string>> = {
  preset: "Test",
  user: "User",
};

const STORAGE_LABEL = { disk: "Local file", browser: "Browser cache" } as const;

/** 950 B, 12 KB, 3.4 MB. */
export function formatBytes(n: number): string {
  if (n < 1000) return `${String(n)} B`;
  if (n < 999_500) return `${String(Math.round(n / 1000))} KB`;
  return `${(n / 1_000_000).toFixed(1)} MB`;
}

/** A built-in scenario made to be played is not labelled as a test. */
const PREMADE_LABEL = "Premade";

const COUNTED: readonly { readonly id: CountGroup; readonly label: string }[] = [
  { id: "manifest", label: "Manifest" },
  { id: "library", label: "Library" },
];

/**
 * Table of scenarios (human feedback 13, 14): Blueprint, Manifest and Library (SCR-320, SCR-470).
 * The Scenario Inspector ends a row in the two sizes and one actions cell; with `lobby` (the Play
 * lobby) it ends in Play, Record, EP and Settings cells.
 */
export function ScenarioTable(props: {
  readonly rows: readonly ScenarioSummary[];
  readonly actions?: (row: ScenarioSummary) => JSX.Element | null;
  /** Renders a row's last four cells: Play, Record, EP and Settings. */
  readonly lobby?: (row: ScenarioSummary) => JSX.Element;
  readonly selectedId?: string | undefined;
  /** A small mark shown beside the scenario name (the New and Updated icons). */
  readonly badge?: (row: ScenarioSummary) => JSX.Element | null;
  /** Ids of the collectibles found per scenario, for the lobby's Collectibles column. */
  readonly found?: ReadonlyMap<string, readonly string[] | undefined> | undefined;
  readonly caption?: string;
}): JSX.Element {
  const { lobby } = props;
  // Only your own scenarios are stored somewhere worth naming.
  const storage = props.rows.some((r) => r.source === "user");
  return (
    <div class="scn-table-wrap">
      <table class={lobby ? "scn-table scn-table--lobby" : "scn-table"}>
        {props.caption ? <caption class="scn-table__caption">{props.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Source</th>
            {storage ? <th scope="col">Storage</th> : null}
            <th scope="col">Floors</th>
            <th scope="col" class="scn-table__el scn-section--blueprint">
              Blueprint
            </th>
            {COUNTED.map((c) => (
              <th key={c.id} scope="col" class={`scn-table__el scn-section--${c.id}`}>
                {c.label}
              </th>
            ))}
            {lobby ? <th scope="col">Collectibles</th> : null}
            <LastHeads lobby={lobby !== undefined} />
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row) => (
            <tr key={row.id} class={row.id === props.selectedId ? "scn-table__row--selected" : ""}>
              <th scope="row" class="scn-table__name">
                {row.name}
                {props.badge?.(row)}
                {row.description ? <span class="scn-table__desc">{row.description}</span> : null}
              </th>
              <td data-label="Source">
                {row.premade && row.source === "preset" ? PREMADE_LABEL : SOURCE_LABEL[row.source]}
              </td>
              {storage ? (
                <td data-label="Storage">{row.location ? STORAGE_LABEL[row.location] : "–"}</td>
              ) : null}
              <td data-label="Floors">{row.floors ?? "–"}</td>
              <BlueprintCell row={row} named={lobby === undefined} />
              {COUNTED.map((c) => (
                <CountCell key={c.id} row={row} group={c.id} label={c.label} />
              ))}
              {lobby ? <FoundCell row={row} found={props.found?.get(row.id)} /> : null}
              {lobby ? (
                lobby(row)
              ) : (
                <>
                  <td class="scn-table__num" data-label="Config Size">
                    {row.size ? `${row.size.lines.toLocaleString()} lines` : "–"}
                  </td>
                  <td class="scn-table__num" data-label="File Size">
                    {row.size ? formatBytes(row.size.bytes) : "–"}
                  </td>
                  <td class="scn-table__actions">{props.actions?.(row)}</td>
                </>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Collectibles found over all runs, of those there are; N/A for a scenario without any. */
function FoundCell(props: {
  readonly row: ScenarioSummary;
  readonly found: readonly string[] | undefined;
}): JSX.Element {
  const all = props.row.collectibles;
  const got = all.filter((id) => props.found?.includes(id)).length;
  return (
    <td class="scn-table__num scn-found" data-label="Collectibles">
      {all.length === 0
        ? "N/A"
        : `${got === all.length ? "✓ " : ""}${String(got)} / ${String(all.length)}`}
    </td>
  );
}

/** The last column heads: what the lobby offers, or the Inspector's sizes and actions. */
function LastHeads(props: { readonly lobby: boolean }): JSX.Element {
  if (props.lobby)
    return (
      <>
        <th scope="col">Play</th>
        <th scope="col">Record</th>
        <th scope="col">EP</th>
        <th scope="col">Settings</th>
      </>
    );
  return (
    <>
      <th scope="col" title="Lines in all the JSON files">
        Config Size
      </th>
      <th scope="col" title="Size of every file in the scenario">
        File Size
      </th>
      <th scope="col">
        <span class="visually-hidden">Actions</span>
      </th>
    </>
  );
}

/** ✓ or –; in the Scenario Inspector (`named`), the building's name when the blueprint gives one. */
function BlueprintCell(props: {
  readonly row: ScenarioSummary;
  readonly named: boolean;
}): JSX.Element {
  const present = props.row.elements.blueprint.present;
  const name = props.named && present ? props.row.building : undefined;
  return (
    <td
      class={`scn-table__el scn-table__el--${present ? "yes" : "no"}`}
      data-label="Blueprint"
      title={`Blueprint: ${present ? "present" : "missing"}`}
    >
      {name === undefined ? (
        <>
          <span aria-hidden="true">{present ? "✓" : "–"}</span>
          <span class="visually-hidden">{present ? "present" : "missing"}</span>
        </>
      ) : (
        <span class="scn-table__building">{name}</span>
      )}
    </td>
  );
}

/** "5/7", with a green ✓ when the scenario has every possible file. */
function CountCell(props: {
  readonly row: ScenarioSummary;
  readonly group: CountGroup;
  readonly label: string;
}): JSX.Element {
  const { have, total, missing } = props.row.counts[props.group];
  const full = have === total;
  return (
    <td
      class={`scn-table__el${full ? " scn-table__el--yes" : ""}`}
      data-label={props.label}
      title={full ? `${props.label}: complete` : `${props.label} missing: ${missing.join(", ")}`}
    >
      {String(have)}/{String(total)}
      {full ? <span aria-hidden="true"> ✓</span> : null}
    </td>
  );
}
