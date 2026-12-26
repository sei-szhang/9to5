import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { HelpMark, ZoomImage, type ModalStore } from "../../ui";
import worldMap from "../../../docs/spec/world-map.md?raw";
import { parseChapters, type Chapter } from "../manual/chapters";
import { Markdown } from "../manual/Markdown";
import diagram from "./diagrams/world-map.svg";

/** The page's `##` sections. */
const SECTIONS = parseChapters(worldMap);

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

/** The search box and the sections it leaves, beside the one shown. */
function Contents(props: {
  readonly current: Chapter | undefined;
  readonly onPick: (id: string) => void;
}): JSX.Element {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const found = SECTIONS.filter((c) => c.search.includes(q));
  return (
    <nav class="scn-map__contents" aria-label="Contents">
      <input
        type="search"
        class="ui-input manual__search"
        placeholder="Search the help"
        aria-label="Search the help"
        value={query}
        onInput={(e) => {
          setQuery(e.currentTarget.value);
        }}
      />
      <ol class="scn-map__sections">
        {found.map((c) => (
          <li key={c.id}>
            <button
              type="button"
              class="scn-map__section"
              aria-current={c.id === props.current?.id ? "page" : undefined}
              onClick={() => {
                props.onPick(c.id);
              }}
            >
              {c.title}
            </button>
          </li>
        ))}
      </ol>
      {found.length === 0 ? <p class="muted">No section has these words.</p> : null}
    </nav>
  );
}

/**
 * The World Editor's help (docs/spec/world-map.md), laid out like the manual: searchable sections
 * on the left (SCR-1790). For the Help buttons of the World Inspector and the World Editor.
 */
export function MapHelp(): JSX.Element {
  const [at, setAt] = useState<string | undefined>();
  const current = SECTIONS.find((c) => c.id === at) ?? SECTIONS[0];
  return (
    <div class="scn-map">
      <Contents current={current} onPick={setAt} />
      {current ? (
        <article class="scn-map__page">
          <h3>{current.title}</h3>
          <Markdown key={current.id} text={current.text} mermaid={mapDiagram} />
        </article>
      ) : null}
    </div>
  );
}

/** Opens the help, from the World Inspector or the World Editor. */
export function openWorldHelp(modals: ModalStore): void {
  void modals.open<boolean>({
    title: "World Editor help",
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
