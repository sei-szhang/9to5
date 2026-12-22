import type { JSX } from "preact";
import scenarioMap from "../../../docs/scenario-map.md?raw";
import { Markdown } from "../manual/Markdown";
import diagram from "./diagrams/scenario-map.svg";

/** The page's one mermaid block, shown as the SVG rendered from it (`npm run diagrams`). */
function mapDiagram(): JSX.Element {
  return (
    <div class="scn-map__scroll">
      <img
        class="scn-map__diagram"
        src={diagram}
        alt="Which Blueprint, Manifest and Library tabs use names from which others"
      />
    </div>
  );
}

/**
 * The scenario map page (docs/scenario-map.md), for the Help button of the Scenario Editor and
 * the user manual.
 */
export function MapHelp(): JSX.Element {
  // The popup has the page's title already, so the first heading is left out.
  return (
    <Markdown class="scn-map" text={scenarioMap.replace(/^# .*\r?\n/, "")} mermaid={mapDiagram} />
  );
}
