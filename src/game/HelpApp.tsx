import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button } from "../ui";
import { HELP_PAGES, pageAfter, type HelpDiagram, type HelpPage } from "./help-pages";

const box = { fill: "#e8eef7", stroke: "#4a5d7a", "stroke-width": 2 } as const;

/** Simple inline diagrams, one per {@link HelpDiagram}. */
const DIAGRAMS: Readonly<Record<HelpDiagram, () => JSX.Element>> = {
  calendar: () => (
    <svg
      viewBox="0 0 400 90"
      role="img"
      aria-label="A day from 9 to 5 with two meetings and a line at the current time"
    >
      <rect x={10} y={30} width={380} height={40} rx={4} {...box} />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((h) => (
        <g key={h}>
          <path d={`M${10 + h * 47.5} 30 v40`} stroke="#b7c3d6" stroke-width="1" />
          <text x={10 + h * 47.5} y={22} text-anchor="middle" font-size="10" fill="#1b2433">
            {String(((h + 8) % 12) + 1)}
          </text>
        </g>
      ))}
      <rect x={105} y={36} width={24} height={28} rx={3} fill="#7e57c2" />
      <rect x={295} y={36} width={36} height={28} rx={3} fill="#7e57c2" />
      <path d="M200 26 v48" stroke="#e53935" stroke-width="2" />
      <text x={200} y={86} text-anchor="middle" font-size="10" fill="#1b2433">
        now
      </text>
    </svg>
  ),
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
  access: () => (
    <svg viewBox="0 0 400 80" role="img" aria-label="A locked door opens at a time or by a task">
      {(
        [
          ["Locked", "#d32f2f", 0],
          ["Time or task", "#4a5d7a", 1],
          ["Unlocked", "#2e7d32", 2],
        ] as const
      ).map(([t, color, i]) => (
        <g key={t}>
          <rect x={20 + i * 135} y={20} width={100} height={40} rx={6} fill={color} />
          <text x={70 + i * 135} y={45} text-anchor="middle" font-size="13" fill="#fff">
            {t}
          </text>
          {i < 2 ? <path d={`M${122 + i * 135} 40 h31`} stroke="#4a5d7a" stroke-width="2" /> : null}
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
