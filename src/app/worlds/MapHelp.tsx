import type { JSX } from "preact";
import { HelpMark, ZoomImage, type ModalStore } from "../../ui";
import worldMap from "../../../docs/spec/world-map.md?raw";
import { Markdown } from "../manual/Markdown";
import diagram from "./diagrams/world-map.svg";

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
 * The world map page (docs/spec/world-map.md), for the Help buttons of the World Inspector and
 * the World Editor, and the user manual.
 */
export function MapHelp(): JSX.Element {
  // The popup has the page's title already, so the first heading is left out.
  return (
    <Markdown class="scn-map" text={worldMap.replace(/^# .*\r?\n/, "")} mermaid={mapDiagram} />
  );
}

/** Opens the world map page, from the World Inspector or the World Editor. */
export function openWorldHelp(modals: ModalStore): void {
  void modals.open<boolean>({
    title: "How a world fits together",
    dismissResult: false,
    render: () => <MapHelp />,
  });
}

/** The Help button that opens {@link openWorldHelp}. */
export function WorldHelpButton({ modals }: { readonly modals: ModalStore }): JSX.Element {
  return (
    <HelpMark
      onClick={() => {
        openWorldHelp(modals);
      }}
    />
  );
}
