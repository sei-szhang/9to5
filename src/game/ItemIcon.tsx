import type { JSX } from "preact";

/** Built-in pictures of carried items whose task names none, picked by words in the item's name. */
const KINDS: readonly (readonly [RegExp, JSX.Element])[] = [
  [
    /coffee|mug|cup|tea|drink|water/i,
    <path d="M7 12h14v9a5 5 0 0 1-5 5h-4a5 5 0 0 1-5-5zm14 2h2a4 4 0 0 1 0 8h-2M11 4v4m5-4v4" />,
  ],
  [/key|badge|pass|card/i, <path d="M14 20a6 6 0 1 1 1-3l13 0m-4 0v6m-5-6v4" />],
  [
    /report|paper|document|form|file|folder|note|memo|letter|contract|sheet|plan/i,
    <path d="M8 4h11l6 6v18H8zm11 0v6h6M12 16h9m-9 5h9" />,
  ],
  [/cake|donut|snack|lunch|pizza|cookie|food/i, <path d="M6 27h20V16H6zm0-5h20M16 16V9m0-5v2" />],
];

/** A parcel: what everything else looks like. */
const PARCEL = <path d="M4 10l12-6 12 6v14l-12 6-12-6zm0 0l12 6 12-6M16 16v14" />;

/** The picture of a carried item: its own, else a drawn one. */
export function ItemIcon(props: {
  readonly name: string;
  /** The item's own picture, when it has one. */
  readonly url?: string | undefined;
}): JSX.Element {
  if (props.url !== undefined) return <img class="item-icon" src={props.url} alt="" />;
  const drawing = KINDS.find(([re]) => re.test(props.name))?.[1] ?? PARCEL;
  return (
    <svg class="item-icon item-icon--drawn" viewBox="0 0 32 32" aria-hidden="true">
      {drawing}
    </svg>
  );
}
