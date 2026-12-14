import type { JSX } from "preact";
import { hrefFor } from "../router";

/** Play screen until the world and movement milestones land (FR-APP-02). */
export function PlayPlaceholder(): JSX.Element {
  return (
    <div class="screen screen--narrow empty-state">
      <h2>No buildings yet</h2>
      <p>
        Buildings you create in the Building Editor will be listed here, together with a demo
        building made from the sample floor plans. Walking a building arrives with milestones M4 and
        M5.
      </p>
      <a class="ui-button ui-button--primary" href={hrefFor("editor")}>
        Open the Building Editor
      </a>
    </div>
  );
}

/** Editor screen until the import wizard lands (FR-APP-03: initialized only when opened). */
export function EditorPlaceholder(): JSX.Element {
  return (
    <div class="screen screen--narrow empty-state">
      <h2>Building Editor</h2>
      <p>
        The import wizard turns floor plan screenshots into a building in seven steps: Floors,
        Legend, Scale, Extract, Review and Label, Align and Link, Preview and Save. It arrives with
        milestones M3 and M4.
      </p>
    </div>
  );
}
