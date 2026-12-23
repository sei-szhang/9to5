import type { JSX } from "preact";
import "./collect.css";

/** "label ▮▮▮▯ 3 / 4": how much of a set or a floor is done. */
export function CountBar(props: {
  readonly label: string;
  readonly value: number;
  readonly total: number;
}): JSX.Element {
  const full = props.value >= props.total;
  return (
    <div class={`count-bar${full ? " count-bar--full" : ""}`}>
      <span>{props.label}</span>
      <progress aria-label={props.label} value={props.value} max={props.total} />
      <span class="count-bar__value">
        {props.value} / {props.total}
        {full ? " ✓" : ""}
      </span>
    </div>
  );
}
