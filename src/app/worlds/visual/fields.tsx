/**
 * Form controls of the visual JSON editors (issue #152): a set of choices, a color, a number on a
 * slider and a text. Each shows the value it is given and reports the new one.
 */
import type { JSX } from "preact";
import { off } from "../../../ui";

/** Why an editor's controls are off in a built-in world. */
export const READ_ONLY = "This world cannot be changed. Copy it first.";

const capital = (s: string): string => s.charAt(0).toUpperCase() + s.slice(1);

/** One of a few values, as buttons. */
export function ChoiceField<T extends string>(props: {
  readonly label: string;
  readonly options: readonly T[];
  readonly value: T;
  readonly disabled: boolean;
  /** What a button that is off says; by default that the world cannot be changed. */
  readonly why?: string | undefined;
  readonly onChange: (value: T) => void;
}): JSX.Element {
  return (
    <div class="vis-field" role="group" aria-label={props.label}>
      <span class="vis-field__label">{props.label}</span>
      <span class="vis-choices">
        {props.options.map((o) => (
          <button
            key={o}
            type="button"
            class={`ui-button ui-button--small${props.value === o ? " vis-choice--on" : ""}`}
            aria-pressed={props.value === o}
            {...off(props.disabled && (props.why ?? READ_ONLY))}
            onClick={() => {
              props.onChange(o);
            }}
          >
            {capital(o)}
          </button>
        ))}
      </span>
    </div>
  );
}

/** A `#RRGGBB` color: the browser's picker and a few ready swatches. */
export function ColorField(props: {
  readonly label: string;
  readonly value: string;
  readonly swatches: readonly string[];
  readonly disabled: boolean;
  readonly onChange: (value: string) => void;
}): JSX.Element {
  return (
    <div class="vis-field" role="group" aria-label={props.label}>
      <span class="vis-field__label">{props.label}</span>
      <span class="vis-choices">
        <input
          type="color"
          class="vis-color"
          aria-label={`${props.label} picker`}
          value={props.value.toLowerCase()}
          disabled={props.disabled}
          onInput={(e) => {
            props.onChange(e.currentTarget.value);
          }}
        />
        {props.swatches.map((c) => (
          <button
            key={c}
            type="button"
            class={`vis-swatch${props.value.toLowerCase() === c ? " vis-swatch--on" : ""}`}
            style={{ background: c }}
            aria-label={`${props.label} ${c}`}
            aria-pressed={props.value.toLowerCase() === c}
            {...off(props.disabled && READ_ONLY)}
            onClick={() => {
              props.onChange(c);
            }}
          />
        ))}
      </span>
    </div>
  );
}

/** A whole number around 0, on a slider with a number box. */
export function OffsetField(props: {
  readonly label: string;
  /** The slider's color (a CSS color), as the value's bar has in the game. */
  readonly color?: string;
  readonly value: number;
  readonly max: number;
  readonly disabled: boolean;
  readonly onChange: (value: number) => void;
}): JSX.Element {
  const { max } = props;
  const set = (raw: string): void => {
    const n = Number(raw);
    if (raw.trim() === "" || raw === "-" || !Number.isFinite(n)) return;
    props.onChange(Math.min(max, Math.max(-max, Math.round(n))));
  };
  return (
    <div
      class="vis-field vis-field--slider"
      style={{
        "--vis-color": props.color ?? "var(--color-accent)",
        "--vis-from": `${String(50 + (Math.min(0, props.value) / max) * 50)}%`,
        "--vis-to": `${String(50 + (Math.max(0, props.value) / max) * 50)}%`,
      }}
    >
      <span class="vis-field__label">{props.label}</span>
      <input
        type="range"
        min={-max}
        max={max}
        step={1}
        aria-label={props.label}
        value={props.value}
        disabled={props.disabled}
        onInput={(e) => {
          set(e.currentTarget.value);
        }}
      />
      <input
        type="number"
        class="vis-number"
        min={-max}
        max={max}
        aria-label={`${props.label} value`}
        value={props.value}
        disabled={props.disabled}
        onChange={(e) => {
          set(e.currentTarget.value);
        }}
      />
    </div>
  );
}
