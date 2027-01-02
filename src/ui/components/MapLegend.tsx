import type { JSX } from "preact";
import { FLAG_PATH } from "../../core";

/** A symbol drawn on a map: the Blueprint View's and the in-game map's (SCR-864). */
export type MapSymbol =
  | "door"
  | "opening"
  | "stop"
  | "start"
  | "block"
  | "you"
  | "person"
  | "computer"
  | "item"
  | "meeting"
  | "goal"
  | "treasure"
  | "stairs"
  | "elevator"
  | "locked"
  | "unlocked";

const dot = (fill: string): JSX.Element => <circle cx="8" cy="8" r="5.5" fill={fill} />;
const square = (fill: string): JSX.Element => (
  <rect x="2.5" y="2.5" width="11" height="11" fill={fill} />
);
const lettered = (letter: string): JSX.Element => (
  <>
    {square("#2f80ed")}
    <text x="8" y="11.2" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">
      {letter}
    </text>
  </>
);
const padlock = (fill: string, shackle: string): JSX.Element => (
  <>
    <path d={shackle} fill="none" stroke={fill} stroke-width="1.8" />
    <rect x="2.5" y="7" width="9" height="7.5" fill={fill} />
  </>
);

/** Each symbol's name, and its drawing in a 16 px box, in the colors the maps use. */
const SYMBOLS: Readonly<Record<MapSymbol, readonly [string, JSX.Element]>> = {
  door: ["Door", dot("#2e7d32")],
  opening: ["Opening", dot("#0288d1")],
  stop: ["Stairs or elevator", square("#6a1b9a")],
  start: ["Start", <path d="M8 2 L14 13.5 L2 13.5Z" fill="#ef6c00" />],
  block: ["Column, shaft or void", square("#888")],
  you: ["You", <path d="M15 8 L2 14 L5 8 L2 2Z" fill="#2f80ed" />],
  person: [
    "Person",
    <>
      {dot("#d9534f")}
      <circle cx="8" cy="6.4" r="1.7" fill="#fff" />
      <rect x="5.5" y="8.4" width="5" height="2.4" fill="#fff" />
    </>,
  ],
  computer: [
    "Computer",
    <>
      {square("#e07a00")}
      <rect x="4.5" y="4.5" width="7" height="4.5" fill="#4fc3f7" />
    </>,
  ],
  item: [
    "Item",
    <>
      <path d="M8 1 L15 8 L8 15 L1 8Z" fill="#00897b" />
      <path d="M8 5.6 L10.4 8 L8 10.4 L5.6 8Z" fill="#fff" />
    </>,
  ],
  meeting: [
    "Meeting room",
    <>
      {square("#7e57c2")}
      <rect x="2.5" y="2.5" width="11" height="3" fill="#fff" stroke="#7e57c2" />
      <rect x="5" y="8" width="2" height="2" fill="#fff" />
      <rect x="9" y="8" width="2" height="2" fill="#fff" />
    </>,
  ],
  goal: [
    "Task goal",
    <>
      {dot("#f2c94c")}
      <path d={FLAG_PATH} fill="#1c1f24" transform="translate(3.6 3.8) scale(0.36)" />
    </>,
  ],
  treasure: [
    "Collectible",
    <path d="M8 1 L10 6 L15 6 L11 9.5 L12.5 15 L8 11.8 L3.5 15 L5 9.5 L1 6 L6 6Z" fill="#ffb300" />,
  ],
  stairs: ["Stairs", lettered("S")],
  elevator: ["Elevator", lettered("E")],
  locked: ["Locked door", padlock("#d32f2f", "M4.5 7 V5 a2.5 2.5 0 0 1 5 0 V7")],
  unlocked: ["Unlocked door", padlock("#2e7d32", "M8.5 7 V5 a2.5 2.5 0 0 1 5 0 V6")],
};

/** The computer's square with a world's own character in place of its screen. */
const marked = (mark: string): JSX.Element => (
  <>
    {square("#e07a00")}
    <text x="8" y="11.4" fill="#fff" font-size="9" font-weight="700" text-anchor="middle">
      {mark}
    </text>
  </>
);

/** One map symbol on its own, named by `label`, to stand for a word in a window. */
export function MapSymbolIcon(props: {
  readonly symbol: MapSymbol;
  readonly label: string;
}): JSX.Element {
  return (
    <svg class="ui-symbol" viewBox="0 0 16 16" role="img" aria-label={props.label}>
      <title>{props.label}</title>
      {SYMBOLS[props.symbol][1]}
    </svg>
  );
}

/** A compact key to a map's symbols, one row that wraps. */
export function MapLegend(props: {
  readonly symbols: readonly MapSymbol[];
  /** A world's own name and mark for the computer (SCR-2000). */
  readonly station?: { readonly label: string; readonly mark?: string | undefined };
  /** Words after a symbol's name, e.g. "(Teleport)". */
  readonly notes?: Partial<Record<MapSymbol, string>>;
}): JSX.Element {
  return (
    <ul class="ui-legend" aria-label="Legend">
      {props.symbols.map((s) => {
        const own = s === "computer" ? props.station : undefined;
        return (
          <li key={s}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              {own?.mark === undefined ? SYMBOLS[s][1] : marked(own.mark)}
            </svg>
            {own?.label ?? SYMBOLS[s][0]}
            {props.notes?.[s] === undefined ? "" : ` ${props.notes[s]}`}
          </li>
        );
      })}
    </ul>
  );
}
