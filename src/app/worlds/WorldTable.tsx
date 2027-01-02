import type { JSX } from "preact";
import "./worlds.css";
import type { CountGroup, WorldSource, WorldSummary } from "./analyze";
import { playedText } from "./progress";

/** Labels of the world sources. */
const SOURCE_LABEL: Readonly<Record<WorldSource, string>> = {
  preset: "Tutorial",
  user: "User",
};

const STORAGE_LABEL = { disk: "Local file", browser: "Browser cache" } as const;

/** A size for a column headed "(KB)": 1, 12, 3,400. Anything there at all is at least 1. */
export function formatKB(bytes: number): string {
  return (bytes > 0 ? Math.max(1, Math.round(bytes / 1000)) : 0).toLocaleString("en-US");
}

/** A built-in world made to be played is not labelled as a tutorial. */
const SHELF_LABEL = { tutorial: SOURCE_LABEL.preset, story: "Story", challenge: "Challenge" };

const COUNTED: readonly { readonly id: CountGroup; readonly label: string }[] = [
  { id: "manifest", label: "Manifest" },
  { id: "library", label: "Library" },
];

/** The two collections a world keeps across runs (SCR-2670, SCR-1071). */
export type CollectionKind = "network" | "collectibles";

const COLLECTION_LABEL: Readonly<Record<CollectionKind, string>> = {
  network: "Network",
  collectibles: "Collectibles",
};

/** What a world has collected so far. */
export interface Collected {
  readonly found?: readonly string[] | undefined;
  readonly networked?: readonly string[] | undefined;
}

/**
 * Table of worlds (human feedback 13, 14): Blueprint, Manifest and Library (SCR-320, SCR-470).
 * The World Inspector ends a row in the two sizes and one actions cell; with `lobby` (the Play
 * lobby) it starts with a Play cell and ends in Completion, EP and Perks cells, and shows the world's parts only when
 * `detailed`.
 */
export function WorldTable(props: {
  readonly rows: readonly WorldSummary[];
  readonly actions?: (row: WorldSummary) => JSX.Element | null;
  /** Renders a row's last three cells: Completion, EP and Perks. */
  readonly lobby?: (row: WorldSummary) => JSX.Element;
  /** Renders the lobby's first cell, beside the world's name. */
  readonly play?: (row: WorldSummary) => JSX.Element;
  /** The lobby's extra columns: source, storage, floors, days and the world's parts. */
  readonly detailed?: boolean;
  readonly selectedId?: string | undefined;
  /** A small mark shown beside the world name (the New and Updated icons). */
  readonly badge?: (row: WorldSummary) => JSX.Element | null;
  /** Real time played per world, in milliseconds, for the lobby's Played column. */
  readonly played?: ReadonlyMap<string, number> | undefined;
  /** What each world has collected, for the lobby's Network and Collectibles columns. */
  readonly collected?: ReadonlyMap<string, Collected> | undefined;
  /** Opens what a cell of those columns counts. */
  readonly onCollection?: ((row: WorldSummary, what: CollectionKind) => void) | undefined;
  readonly caption?: string;
}): JSX.Element {
  const { lobby } = props;
  const parts = !lobby || props.detailed === true;
  // Only your own worlds are stored somewhere worth naming.
  const storage = props.rows.some((r) => r.source === "user");
  return (
    <div class="scn-table-wrap">
      <table class={lobby ? "scn-table scn-table--lobby" : "scn-table"}>
        {props.caption ? <caption class="scn-table__caption">{props.caption}</caption> : null}
        <thead>
          <tr>
            {lobby ? (
              <th scope="col" class="scn-table__play">
                Play
              </th>
            ) : null}
            <th scope="col">World</th>
            {parts ? <PartHeads storage={storage} /> : null}
            {lobby ? <NumHead>Played</NumHead> : null}
            <LastHeads lobby={lobby !== undefined} />
          </tr>
        </thead>
        <tbody>
          {props.rows.map((row) => (
            <tr key={row.id} class={row.id === props.selectedId ? "scn-table__row--selected" : ""}>
              {props.play?.(row)}
              <th scope="row" class="scn-table__name">
                {row.name}
                {props.badge?.(row)}
                {row.description ? <span class="scn-table__desc">{row.description}</span> : null}
              </th>
              {parts ? <PartCells row={row} storage={storage} named={!lobby} /> : null}
              {lobby ? (
                <td class="scn-table__num scn-num" data-label="Played">
                  {playedText(props.played?.get(row.id) ?? 0)}
                </td>
              ) : null}
              {lobby ? (
                <>
                  {lobby(row)}
                  <CollectionCells
                    row={row}
                    got={props.collected?.get(row.id)}
                    onOpen={props.onCollection}
                  />
                </>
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

/** The headings of what a world is made of and where it is from. */
function PartHeads(props: { readonly storage: boolean }): JSX.Element {
  return (
    <>
      <th scope="col">Source</th>
      {props.storage ? <th scope="col">Storage</th> : null}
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
    </>
  );
}

function PartCells(props: {
  readonly row: WorldSummary;
  readonly storage: boolean;
  readonly named: boolean;
}): JSX.Element {
  const { row } = props;
  return (
    <>
      <td data-label="Source">
        {row.source === "preset" ? SHELF_LABEL[row.shelf] : SOURCE_LABEL[row.source]}
      </td>
      {props.storage ? (
        <td data-label="Storage">{row.location ? STORAGE_LABEL[row.location] : "–"}</td>
      ) : null}
      <td class="scn-num" data-label="Floors">
        {row.floors ?? "–"}
      </td>
      <td class="scn-num" data-label="Days">
        {row.days ?? "–"}
      </td>
      <BlueprintCell row={row} named={props.named} />
      {COUNTED.map((c) => (
        <CountCell key={c.id} row={row} group={c.id} label={c.label} />
      ))}
    </>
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

/** A lobby row's Network and Collectibles cells. */
function CollectionCells(props: {
  readonly row: WorldSummary;
  readonly got: Collected | undefined;
  readonly onOpen: ((row: WorldSummary, what: CollectionKind) => void) | undefined;
}): JSX.Element {
  const { row, got, onOpen } = props;
  return (
    <>
      <CollectedCell
        row={row}
        what="network"
        all={row.networkable}
        got={got?.networked}
        onOpen={onOpen}
      />
      <CollectedCell
        row={row}
        what="collectibles"
        all={row.collectibles}
        got={got?.found}
        onOpen={onOpen}
      />
    </>
  );
}

/** "2 / 8" of a collection, which opens it; "N/A" where the world has nothing to collect. */
function CollectedCell(props: {
  readonly row: WorldSummary;
  readonly what: CollectionKind;
  readonly all: readonly string[];
  readonly got: readonly string[] | undefined;
  readonly onOpen: ((row: WorldSummary, what: CollectionKind) => void) | undefined;
}): JSX.Element {
  const { row, what, all, onOpen } = props;
  const got = all.filter((id) => props.got?.includes(id)).length;
  const text = `${got === all.length ? "✓ " : ""}${String(got)} / ${String(all.length)}`;
  const label = COLLECTION_LABEL[what];
  return (
    <td class="scn-table__num scn-num scn-found" data-label={label}>
      {all.length === 0 ? (
        "N/A"
      ) : (
        <button
          type="button"
          class="scn-link"
          aria-label={`${label} of ${row.name}: ${String(got)} of ${String(all.length)}`}
          data-testid={`open-${what}`}
          onClick={() => {
            onOpen?.(row, what);
          }}
        >
          {text}
        </button>
      )}
    </td>
  );
}

/** The last column heads: what the lobby offers, or the Inspector's sizes and actions. */
function LastHeads(props: { readonly lobby: boolean }): JSX.Element {
  if (props.lobby)
    return (
      <>
        <th scope="col" class="scn-num">
          Completion
        </th>
        <th scope="col" class="scn-num">
          EP
        </th>
        <th scope="col">Perks</th>
        <NumHead>{COLLECTION_LABEL.network}</NumHead>
        <NumHead>{COLLECTION_LABEL.collectibles}</NumHead>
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
