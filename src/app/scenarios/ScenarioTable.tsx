import type { JSX } from "preact";
import "./scenarios.css";
import {
  ELEMENTS,
  type CountGroup,
  type ElementId,
  type ScenarioSource,
  type ScenarioSummary,
} from "./analyze";

/** Labels of the scenario sources. */
export const SOURCE_LABEL: Readonly<Record<ScenarioSource, string>> = {
  preset: "Preset",
  user: "Yours",
  saved: "Saved in browser",
};

const COUNTED: readonly { readonly id: CountGroup; readonly label: string }[] = [
  { id: "manifest", label: "Manifest" },
  { id: "library", label: "Library" },
];

/**
 * Table of scenarios (human feedback 13, 14). The Scenario Inspector shows a present/missing cell
 * per element and one actions cell. With `lobby` (the Play lobby, SCR-320) the elements are
 * summed up as Blueprint, Manifest and Library, and the row ends in Play, Record and Settings cells.
 */
export function ScenarioTable(props: {
  readonly rows: readonly ScenarioSummary[];
  readonly actions?: (row: ScenarioSummary) => JSX.Element | null;
  /** Renders a row's last three cells: Play, Record and Settings. */
  readonly lobby?: (row: ScenarioSummary) => JSX.Element;
  readonly selectedId?: string | undefined;
  /** A small mark shown beside the scenario name (the New and Updated icons). */
  readonly badge?: (row: ScenarioSummary) => JSX.Element | null;
  readonly caption?: string;
}): JSX.Element {
  const { lobby } = props;
  const columns = lobby ? ELEMENTS.filter((e) => e.id === "blueprint") : ELEMENTS;
  return (
    <div class="scn-table-wrap">
      <table class={lobby ? "scn-table scn-table--lobby" : "scn-table"}>
        {props.caption ? <caption class="scn-table__caption">{props.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Source</th>
            <th scope="col">Floors</th>
            {columns.map((e) => (
              <th key={e.id} scope="col" class="scn-table__el">
                {e.label}
              </th>
            ))}
            {lobby ? (
              <>
                {COUNTED.map((c) => (
                  <th key={c.id} scope="col" class="scn-table__el">
                    {c.label}
                  </th>
                ))}
                <th scope="col">Play</th>
                <th scope="col">Record</th>
                <th scope="col">Settings</th>
              </>
            ) : (
              <th scope="col">
                <span class="visually-hidden">Actions</span>
              </th>
            )}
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
              <td data-label="Source">{SOURCE_LABEL[row.source]}</td>
              <td data-label="Floors">{row.floors ?? "–"}</td>
              {columns.map((e) => (
                <PresentCell key={e.id} row={row} id={e.id} label={e.label} />
              ))}
              {lobby ? (
                <>
                  {COUNTED.map((c) => (
                    <CountCell key={c.id} row={row} group={c.id} label={c.label} />
                  ))}
                  {lobby(row)}
                </>
              ) : (
                <td class="scn-table__actions">{props.actions?.(row)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PresentCell(props: {
  readonly row: ScenarioSummary;
  readonly id: ElementId;
  readonly label: string;
}): JSX.Element {
  const present = props.row.elements[props.id].present;
  return (
    <td
      class={`scn-table__el scn-table__el--${present ? "yes" : "no"}`}
      data-label={props.label}
      title={`${props.label}: ${present ? "present" : "missing"}`}
    >
      <span aria-hidden="true">{present ? "✓" : "–"}</span>
      <span class="visually-hidden">{present ? "present" : "missing"}</span>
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
