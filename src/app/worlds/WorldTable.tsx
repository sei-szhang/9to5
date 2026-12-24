import type { JSX } from "preact";
import "./worlds.css";
import type { CountGroup, WorldSource, WorldSummary } from "./analyze";

/** Labels of the world sources. */
export const SOURCE_LABEL: Readonly<Record<WorldSource, string>> = {
  preset: "Test",
  user: "User",
};

const STORAGE_LABEL = { disk: "Local file", browser: "Browser cache" } as const;

/** A size for a column headed "(KB)": 1, 12, 3,400. Anything there at all is at least 1. */
export function formatKB(bytes: number): string {
  return (bytes > 0 ? Math.max(1, Math.round(bytes / 1000)) : 0).toLocaleString("en-US");
}

/** A built-in world made to be played is not labelled as a test. */
const SHELF_LABEL = { test: SOURCE_LABEL.preset, themed: "Themed", challenge: "Challenge" };

const COUNTED: readonly { readonly id: CountGroup; readonly label: string }[] = [
  { id: "manifest", label: "Manifest" },
  { id: "library", label: "Library" },
];

/**
 * Table of worlds (human feedback 13, 14): Blueprint, Manifest and Library (SCR-320, SCR-470).
 * The World Inspector ends a row in the two sizes and one actions cell; with `lobby` (the Play
 * lobby) it ends in Play, PP Record, EP and Perks cells.
 */
export function WorldTable(props: {
  readonly rows: readonly WorldSummary[];
  readonly actions?: (row: WorldSummary) => JSX.Element | null;
  /** Renders a row's last four cells: Play, PP Record, EP and Perks. */
  readonly lobby?: (row: WorldSummary) => JSX.Element;
  readonly selectedId?: string | undefined;
  /** A small mark shown beside the world name (the New and Updated icons). */
  readonly badge?: (row: WorldSummary) => JSX.Element | null;
  /** Ids of the collectibles found per world, for the lobby's Collectibles column. */
  readonly found?: ReadonlyMap<string, readonly string[] | undefined> | undefined;
  readonly caption?: string;
}): JSX.Element {
  const { lobby } = props;
  // Only your own worlds are stored somewhere worth naming.
  const storage = props.rows.some((r) => r.source === "user");
  return (
    <div class="scn-table-wrap">
      <table class={lobby ? "scn-table scn-table--lobby" : "scn-table"}>
        {props.caption ? <caption class="scn-table__caption">{props.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">World</th>
            <th scope="col">Source</th>
            {storage ? <th scope="col">Storage</th> : null}
            <NumHead>Floors</NumHead>
            <NumHead>Days</NumHead>
            <th scope="col" class="scn-table__el scn-section--blueprint">
              Blueprint
            </th>
            {COUNTED.map((c) => (
              <th key={c.id} scope="col" class={`scn-table__el scn-section--${c.id}`}>
                {c.label}
              </th>
            ))}
            {lobby ? <NumHead>Collectibles</NumHead> : null}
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
                {row.source === "preset" ? SHELF_LABEL[row.shelf] : SOURCE_LABEL[row.source]}
              </td>
              {storage ? (
                <td data-label="Storage">{row.location ? STORAGE_LABEL[row.location] : "–"}</td>
              ) : null}
              <td class="scn-num" data-label="Floors">
                {row.floors ?? "–"}
              </td>
              <td class="scn-num" data-label="Days">
                {row.days ?? "–"}
              </td>
              <BlueprintCell row={row} named={lobby === undefined} />
              {COUNTED.map((c) => (
                <CountCell key={c.id} row={row} group={c.id} label={c.label} />
              ))}
              {lobby ? <FoundCell row={row} found={props.found?.get(row.id)} /> : null}
              {lobby ? (
                lobby(row)
              ) : (
                <>
                  <td class="scn-table__num scn-num" data-label="Config Size (Lines)">
                    {row.size ? row.size.lines.toLocaleString("en-US") : "–"}
                  </td>
                  <td class="scn-table__num scn-num" data-label="File Size (KB)">
                    {row.size ? formatKB(row.size.bytes) : "–"}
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

/** The heading of a column of numbers. */
function NumHead(props: { readonly children: string; readonly title?: string }): JSX.Element {
  return (
    <th scope="col" class="scn-num" title={props.title}>
      {props.children}
    </th>
  );
}

/** Collectibles found over all runs, of those there are; N/A for a world without any. */
function FoundCell(props: {
  readonly row: WorldSummary;
  readonly found: readonly string[] | undefined;
}): JSX.Element {
  const all = props.row.collectibles;
  const got = all.filter((id) => props.found?.includes(id)).length;
  return (
    <td class="scn-table__num scn-num scn-found" data-label="Collectibles">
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
        <th scope="col" class="scn-num">
          PP Record
        </th>
        <th scope="col" class="scn-num">
          EP
        </th>
        <th scope="col">Perks</th>
      </>
    );
  return (
    <>
      <th scope="col" class="scn-num" title="Lines in all the JSON files">
        Config Size (Lines)
      </th>
      <th scope="col" class="scn-num" title="Size of every file in the world">
        File Size (KB)
      </th>
      <th scope="col">
        <span class="visually-hidden">Actions</span>
      </th>
    </>
  );
}

/** ✓ or –; in the World Inspector (`named`), the building's name when the blueprint gives one. */
function BlueprintCell(props: {
  readonly row: WorldSummary;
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

/** "5/7", with a green ✓ when the world has every possible file. */
function CountCell(props: {
  readonly row: WorldSummary;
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
