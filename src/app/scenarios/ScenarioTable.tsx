import type { JSX } from "preact";
import "./scenarios.css";
import { ELEMENTS, type ScenarioSource, type ScenarioSummary } from "./analyze";

/** Labels of the scenario sources. */
export const SOURCE_LABEL: Readonly<Record<ScenarioSource, string>> = {
  preset: "Preset",
  user: "Yours",
  saved: "Saved in browser",
};

/** Table of scenarios with a present/missing cell per element (human feedback 13, 14). */
export function ScenarioTable(props: {
  readonly rows: readonly ScenarioSummary[];
  readonly actions: (row: ScenarioSummary) => JSX.Element | null;
  readonly selectedId?: string | undefined;
  /** A small mark shown beside the scenario name (the New and Updated icons). */
  readonly badge?: (row: ScenarioSummary) => JSX.Element | null;
  readonly caption?: string;
}): JSX.Element {
  return (
    <div class="scn-table-wrap">
      <table class="scn-table">
        {props.caption ? <caption class="scn-table__caption">{props.caption}</caption> : null}
        <thead>
          <tr>
            <th scope="col">Scenario</th>
            <th scope="col">Source</th>
            <th scope="col">Floors</th>
            {ELEMENTS.map((e) => (
              <th key={e.id} scope="col" class="scn-table__el">
                {e.label}
              </th>
            ))}
            <th scope="col">
              <span class="visually-hidden">Actions</span>
            </th>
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
              {ELEMENTS.map((e) => {
                const present = row.elements[e.id].present;
                return (
                  <td
                    key={e.id}
                    data-label={e.label}
                    class={`scn-table__el scn-table__el--${present ? "yes" : "no"}`}
                    title={`${e.label}: ${present ? "present" : "missing"}`}
                  >
                    <span aria-hidden="true">{present ? "✓" : "–"}</span>
                    <span class="visually-hidden">{present ? "present" : "missing"}</span>
                  </td>
                );
              })}
              <td class="scn-table__actions">{props.actions(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
