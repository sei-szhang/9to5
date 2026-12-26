import type { JSX } from "preact";
import { off } from "../why";

/** The zoom slider and reset button over a map (SCR-1770): game map and Blueprint View. */
export function MapZoom(props: {
  /** 1 is the whole floor. */
  readonly zoom: number;
  readonly max: number;
  readonly onZoom: (zoom: number) => void;
  /** Back to the whole floor. */
  readonly onReset: () => void;
  /** Why there is nothing to reset. */
  readonly atReset: string | false;
}): JSX.Element {
  return (
    <div class="ui-map-zoom">
      <input
        type="range"
        aria-label="Zoom"
        min={1}
        max={props.max}
        step={0.1}
        value={Math.min(Math.max(props.zoom, 1), props.max)}
        onInput={(e) => {
          props.onZoom(Number(e.currentTarget.value));
        }}
      />
      <button
        type="button"
        class="ui-map-zoom__reset"
        aria-label="Reset view"
        title="Reset view"
        {...off(props.atReset)}
        onClick={props.onReset}
      >
        ↺
      </button>
    </div>
  );
}
