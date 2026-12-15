import type { JSX } from "preact";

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
