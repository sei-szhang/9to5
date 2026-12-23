import type { JSX } from "preact";
import { ZoomImage, type ModalStore } from "../../ui";
import scenarioMap from "../../../docs/spec/scenario-map.md?raw";
import { Markdown } from "../manual/Markdown";
import diagram from "./diagrams/scenario-map.svg";

/** The page's one mermaid block, shown as the SVG rendered from it (`npm run diagrams`). */
function mapDiagram(): JSX.Element {
  return (
    <div class="scn-map__scroll">
      <ZoomImage
        imageClass="scn-map__diagram"
        src={diagram}
        alt="Which Blueprint, Manifest and Library tabs use names from which others"
      />
    </div>
  );
}

/**
 * The scenario map page (docs/spec/scenario-map.md), for the Help buttons of the Scenario Inspector and
 * the Scenario Editor, and the user manual.
 */
export function MapHelp(): JSX.Element {
  // The popup has the page's title already, so the first heading is left out.
  return (
    <Markdown class="scn-map" text={scenarioMap.replace(/^# .*\r?\n/, "")} mermaid={mapDiagram} />
  );
}

/** Opens the scenario map page, from the Scenario Inspector or the Scenario Editor. */
export function openScenarioHelp(modals: ModalStore): void {
  void modals.open<boolean>({
    title: "How a scenario fits together",
    dismissResult: false,
    render: () => <MapHelp />,
  });
}

/** The Help button that opens {@link openScenarioHelp}. */
export function ScenarioHelpButton({ modals }: { readonly modals: ModalStore }): JSX.Element {
  return (
    <button
      type="button"
      class="ui-button"
      title="How the sections and elements of a scenario fit together"
      onClick={() => {
        openScenarioHelp(modals);
      }}
    >
      Help
    </button>
  );
}
