import { useStationWords } from "./station-words";
import { fillStation } from "../workweek";
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, ZoomImage } from "../ui";
import accessSvg from "./diagrams/access.svg";
import calendarSvg from "./diagrams/calendar.svg";
import flowSvg from "./diagrams/flow.svg";
import pointsSvg from "./diagrams/points.svg";
import tasksSvg from "./diagrams/tasks.svg";
import tipsShot from "../../docs/manual/screenshots/map.webp";
import exploreShot from "../../docs/manual/screenshots/object.webp";
import marksShot from "../../docs/manual/screenshots/marks.webp";
import screenShot from "../../docs/manual/screenshots/screen.webp";
import talkShot from "../../docs/manual/screenshots/npc.webp";
import { controlsKind } from "./device-text";
import {
  helpPages,
  pageAfter,
  type HelpDiagram,
  type HelpPage,
  type HelpPoint,
} from "./help-pages";

/**
 * One picture per {@link HelpDiagram}: a flow rendered from `diagrams/*.mmd` (`npm run diagrams`),
 * or a `shot` of the game (`npm run screenshots`).
 */
export const HELP_DIAGRAMS: Readonly<
  Record<HelpDiagram, { readonly src: string; readonly alt: string; readonly shot?: true }>
> = {
  flow: { src: flowSvg, alt: "9 AM start, tasks, 5 PM recap, next day" },
  screen: { src: screenShot, alt: "The screen during a run, with its parts numbered", shot: true },
  marks: { src: marksShot, alt: "The office with an {mark} over your {station}", shot: true },
  talk: { src: talkShot, alt: "An NPC's dialog with a work talk", shot: true },
  tasks: { src: tasksSvg, alt: "Offer, accept, do it, reward" },
  points: { src: pointsSvg, alt: "A task pays a fixed EP and a PP that depends on quality" },
  calendar: { src: calendarSvg, alt: "A meeting: not started, starting, started, done" },
  access: { src: accessSvg, alt: "A locked door unlocks at a set time or by a task" },
  explore: { src: exploreShot, alt: "An object offering a minigame", shot: true },
  tips: { src: tipsShot, alt: "The full map with the popup of the stairs", shot: true },
};

/** The Help! app: a short manual with Back and Next (round 3b item 7). */
export function HelpApp(props: { readonly pages?: readonly HelpPage[] }): JSX.Element {
  const pages = props.pages ?? helpPages(controlsKind());
  const [i, setI] = useState(0);
  const words = useStationWords();
  const page = pages[i];
  const fill = (text: string): string => fillStation(text, words);
  if (!page) return <p>No help pages.</p>;
  const diagram = HELP_DIAGRAMS[page.diagram];
  return (
    <div class="help" data-testid="help-app">
      <h3 data-testid="help-title">{fill(page.title)}</h3>
      <p class="help__lead">{fill(page.lead)}</p>
      <ZoomImage
        key={diagram.src}
        class={diagram.shot ? "help__shot" : "help__diagram"}
        src={diagram.src}
        alt={fill(diagram.alt)}
        button
      />
      <Points class="help__points" numbered={page.numbered} points={page.points} fill={fill} />
      {/* The first page has no Back and the last no Next; their places stay. */}
      <div class="help__nav">
        {i === 0 ? (
          <span />
        ) : (
          <Button
            variant="ghost"
            onClick={() => {
              setI((n) => pageAfter(n, -1, pages.length));
            }}
          >
            Back
          </Button>
        )}
        <span class="help__count" data-testid="help-count">
          {i + 1} / {pages.length}
        </span>
        {i === pages.length - 1 ? (
          <span />
        ) : (
          <Button
            variant="primary"
            onClick={() => {
              setI((n) => pageAfter(n, 1, pages.length));
            }}
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
}

/** A page's points: bullets, or numbers where they name the numbered parts of its picture. */
export function Points(props: {
  readonly class?: string;
  readonly numbered: boolean | undefined;
  readonly points: readonly HelpPoint[];
  readonly fill: (text: string) => string;
}): JSX.Element {
  const List = props.numbered ? "ol" : "ul";
  const { fill } = props;
  return (
    <List class={props.class}>
      {props.points.map((point) =>
        typeof point === "string" ? (
          <li key={point}>{fill(point)}</li>
        ) : (
          <li key={point.text}>
            {fill(point.text)}
            <ul>
              {point.sub.map((line) => (
                <li key={line}>{fill(line)}</li>
              ))}
            </ul>
          </li>
        ),
      )}
    </List>
  );
}
