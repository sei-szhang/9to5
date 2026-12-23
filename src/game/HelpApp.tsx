import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../ui";
import accessSvg from "./diagrams/access.svg";
import calendarSvg from "./diagrams/calendar.svg";
import flowSvg from "./diagrams/flow.svg";
import pointsSvg from "./diagrams/points.svg";
import tasksSvg from "./diagrams/tasks.svg";
import exploreShot from "../../docs/manual/screenshots/object.webp";
import marksShot from "../../docs/manual/screenshots/marks.webp";
import screenShot from "../../docs/manual/screenshots/screen.webp";
import talkShot from "../../docs/manual/screenshots/coworker.webp";
import { HELP_PAGES, pageAfter, type HelpDiagram, type HelpPage } from "./help-pages";

/**
 * One picture per {@link HelpDiagram}: a flow rendered from `diagrams/*.mmd` (`npm run diagrams`),
 * or a `shot` of the game (`npm run screenshots`), which can be clicked to see it larger.
 */
export const HELP_DIAGRAMS: Readonly<
  Record<HelpDiagram, { readonly src: string; readonly alt: string; readonly shot?: true }>
> = {
  flow: { src: flowSvg, alt: "9 AM start, tasks, 5 PM recap, next day" },
  screen: { src: screenShot, alt: "The screen during a run, with its parts numbered", shot: true },
  marks: { src: marksShot, alt: "The office with an @ over your computer", shot: true },
  talk: { src: talkShot, alt: "A coworker's dialog with a work talk", shot: true },
  tasks: { src: tasksSvg, alt: "Offer, accept, do it, reward" },
  points: { src: pointsSvg, alt: "A task pays a fixed EP and a PP that depends on quality" },
  calendar: { src: calendarSvg, alt: "A meeting: not started, starting, started, done" },
  access: { src: accessSvg, alt: "A locked door unlocks at a set time or by a task" },
  explore: { src: exploreShot, alt: "An object offering a minigame", shot: true },
};

/** The Help! app: a short manual with Back and Next (round 3b item 7). */
export function HelpApp(props: { readonly pages?: readonly HelpPage[] }): JSX.Element {
  const pages = props.pages ?? HELP_PAGES;
  const [i, setI] = useState(0);
  const [large, setLarge] = useState(false);
  const page = pages[i];
  if (!page) return <p>No help pages.</p>;
  const diagram = HELP_DIAGRAMS[page.diagram];
  return (
    <div class="help" data-testid="help-app">
      <h3 data-testid="help-title">{page.title}</h3>
      <p class="help__lead">{page.lead}</p>
      {diagram.shot ? (
        <button
          type="button"
          class={`help__shot${large ? " help__shot--large" : ""}`}
          aria-pressed={large}
          title={large ? "Show smaller" : "Show larger"}
          onClick={() => {
            setLarge((on) => !on);
          }}
        >
          <img src={diagram.src} alt={diagram.alt} />
        </button>
      ) : (
        <div class="help__diagram">
          <img src={diagram.src} alt={diagram.alt} />
        </div>
      )}
      <ul class="help__points">
        {page.points.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      <div class="help__nav">
        <Button
          variant="ghost"
          disabled={i === 0}
          onClick={() => {
            setLarge(false);
            setI((n) => pageAfter(n, -1, pages.length));
          }}
        >
          Back
        </Button>
        <span class="help__count" data-testid="help-count">
          {i + 1} / {pages.length}
        </span>
        <Button
          variant="primary"
          disabled={i === pages.length - 1}
          onClick={() => {
            setLarge(false);
            setI((n) => pageAfter(n, 1, pages.length));
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
