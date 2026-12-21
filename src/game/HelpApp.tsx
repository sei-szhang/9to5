import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../ui";
import { HELP_PAGES, pageAfter, type HelpDiagram, type HelpPage } from "./help-pages";

const box = { fill: "#e8eef7", stroke: "#4a5d7a", "stroke-width": 2 } as const;

/** Simple inline diagrams, one per {@link HelpDiagram}. */
const DIAGRAMS: Readonly<Record<HelpDiagram, () => JSX.Element>> = {
  flow: () => (
    <svg viewBox="0 0 400 80" role="img" aria-label="Morning, tasks, 5 PM scorecard, next day">
      {["9 AM Start", "Do tasks", "5 PM Recap", "Next day"].map((t, i) => (
        <g key={t}>
          <rect x={5 + i * 100} y={25} width={90} height={40} rx={6} {...box} />
          <text x={50 + i * 100} y={50} text-anchor="middle" font-size="12" fill="#1b2433">
            {t}
          </text>
          {i < 3 ? <path d={`M${95 + i * 100} 45 h10`} stroke="#4a5d7a" stroke-width="2" /> : null}
        </g>
      ))}
    </svg>
  ),
  controls: () => (
    <svg viewBox="0 0 400 100" role="img" aria-label="W A S D keys and a mouse">
      {[
        ["W", 70, 10],
        ["A", 30, 50],
        ["S", 70, 50],
        ["D", 110, 50],
      ].map(([k, x, y]) => (
        <g key={String(k)}>
          <rect x={Number(x)} y={Number(y)} width={32} height={32} rx={5} {...box} />
          <text
            x={Number(x) + 16}
            y={Number(y) + 21}
            text-anchor="middle"
            font-size="14"
            fill="#1b2433"
          >
            {k}
          </text>
        </g>
      ))}
      <rect x={250} y={10} width={50} height={78} rx={24} {...box} />
      <path d="M275 10 v34 M250 44 h50" stroke="#4a5d7a" stroke-width="2" />
      <text x={325} y={30} font-size="12" fill="#1b2433">
        Click: walk or use
      </text>
      <text x={325} y={60} font-size="12" fill="#1b2433">
        Right-drag: look
      </text>
    </svg>
  ),
  tasks: () => (
    <svg viewBox="0 0 400 80" role="img" aria-label="Offer, accept, do, reward">
      {["Offer", "Accept", "Do it", "Reward"].map((t, i) => (
        <g key={t}>
          <circle cx={50 + i * 100} cy={40} r={26} {...box} />
          <text x={50 + i * 100} y={44} text-anchor="middle" font-size="12" fill="#1b2433">
            {t}
          </text>
          {i < 3 ? <path d={`M${78 + i * 100} 40 h44`} stroke="#4a5d7a" stroke-width="2" /> : null}
        </g>
      ))}
    </svg>
  ),
  points: () => (
    <svg viewBox="0 0 400 80" role="img" aria-label="EP is fixed, PP depends on quality">
      <rect x={10} y={15} width={170} height={24} rx={4} fill="#4a8f5c" />
      <text x={20} y={32} font-size="12" fill="#fff">
        EP: fixed per task
      </text>
      <rect x={10} y={50} width={90} height={24} rx={4} fill="#c98a2b" />
      <rect
        x={100}
        y={50}
        width={160}
        height={24}
        rx={4}
        fill="none"
        stroke="#c98a2b"
        stroke-dasharray="4 3"
      />
      <text x={270} y={67} font-size="12" fill="#1b2433">
        PP: min to max by quality
      </text>
    </svg>
  ),
};

/** The Help! app: a short manual with Back and Next (round 3b item 7). */
export function HelpApp(props: { readonly pages?: readonly HelpPage[] }): JSX.Element {
  const pages = props.pages ?? HELP_PAGES;
  const [i, setI] = useState(0);
  const page = pages[i];
  if (!page) return <p>No help pages.</p>;
  const Diagram = DIAGRAMS[page.diagram];
  return (
    <div class="help" data-testid="help-app">
      <h3 data-testid="help-title">{page.title}</h3>
      <p class="help__lead">{page.lead}</p>
      <div class="help__diagram">
        <Diagram />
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
