import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../ui";
import accessSvg from "./diagrams/access.svg";
import calendarSvg from "./diagrams/calendar.svg";
import controlsSvg from "./diagrams/controls.svg";
import flowSvg from "./diagrams/flow.svg";
import pointsSvg from "./diagrams/points.svg";
import tasksSvg from "./diagrams/tasks.svg";
import { HELP_PAGES, pageAfter, type HelpDiagram, type HelpPage } from "./help-pages";

/** One diagram per {@link HelpDiagram}, rendered from `diagrams/*.mmd` (`npm run diagrams`). */
export const HELP_DIAGRAMS: Readonly<
  Record<HelpDiagram, { readonly src: string; readonly alt: string }>
> = {
  flow: { src: flowSvg, alt: "9 AM start, tasks, 5 PM recap, next day" },
  controls: { src: controlsSvg, alt: "Move, walk or use, turn the camera and zoom" },
  tasks: { src: tasksSvg, alt: "Offer, accept, do it, reward" },
  points: { src: pointsSvg, alt: "A task pays a fixed EP and a PP that depends on quality" },
  calendar: { src: calendarSvg, alt: "A meeting: not started, starting, started, done" },
  access: { src: accessSvg, alt: "A locked door unlocks at a set time or by a task" },
};

/** The Help! app: a short manual with Back and Next (round 3b item 7). */
export function HelpApp(props: { readonly pages?: readonly HelpPage[] }): JSX.Element {
  const pages = props.pages ?? HELP_PAGES;
  const [i, setI] = useState(0);
  const page = pages[i];
  if (!page) return <p>No help pages.</p>;
  const diagram = HELP_DIAGRAMS[page.diagram];
  return (
    <div class="help" data-testid="help-app">
      <h3 data-testid="help-title">{page.title}</h3>
      <p class="help__lead">{page.lead}</p>
      <div class="help__diagram">
        <img src={diagram.src} alt={diagram.alt} />
      </div>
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
            setI((n) => pageAfter(n, 1, pages.length));
          }}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
