import { useState } from "preact/hooks";
import type { JSX } from "preact";
import { Button } from "./Button";

/** Props shared by text-like inputs. */
interface TextLikeProps {
  readonly id: string;
  readonly value: string;
  readonly onInput: (value: string) => void;
  readonly placeholder?: string;
  readonly describedBy?: string;
  readonly invalid?: boolean;
  readonly autoComplete?: string;
}

/** Props for {@link TextInput}. */
export type TextInputProps = TextLikeProps;

/** Single-line text input. Values are rendered as text only (NFR-SEC-01). */
export function TextInput(props: TextInputProps): JSX.Element {
  return (
    <input
      class="ui-input"
      id={props.id}
      type="text"
      value={props.value}
      placeholder={props.placeholder}
      spellcheck={false}
      autoComplete={props.autoComplete ?? "off"}
      aria-describedby={props.describedBy}
      aria-invalid={props.invalid}
      onInput={(e) => {
        props.onInput(e.currentTarget.value);
      }}
    />
  );
}

/** Props for {@link SecretInput}. */
export type SecretInputProps = TextLikeProps;

/** Masked input with a show/hide toggle, for API keys (FR-PLT-01, NFR-SEC-02). */
export function SecretInput(props: SecretInputProps): JSX.Element {
  const [shown, setShown] = useState(false);
  return (
    <div class="ui-input-group">
      {shown ? (
        <input
          class="ui-input"
          id={props.id}
          type="text"
          value={props.value}
          placeholder={props.placeholder}
          spellcheck={false}
          autoComplete="off"
          aria-describedby={props.describedBy}
          onInput={(e) => {
            props.onInput(e.currentTarget.value);
          }}
        />
      ) : (
        <input
          class="ui-input"
          id={props.id}
          type="password"
          value={props.value}
          placeholder={props.placeholder}
          spellcheck={false}
          autoComplete="off"
          aria-describedby={props.describedBy}
          onInput={(e) => {
            props.onInput(e.currentTarget.value);
          }}
        />
      )}
      <Button
        variant="ghost"
        aria-pressed={shown}
        aria-controls={props.id}
        onClick={() => {
          setShown(!shown);
        }}
      >
        {shown ? "Hide" : "Show"}
      </Button>
    </div>
  );
}

/** Props for {@link NumberInput}. */
export interface NumberInputProps {
  readonly id: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step?: number;
  readonly onChange: (value: number) => void;
  readonly describedBy?: string;
  readonly disabled?: boolean;
}

/** Numeric input that only reports finite values within range. */
export function NumberInput(props: NumberInputProps): JSX.Element {
  return (
    <input
      class="ui-input"
      id={props.id}
      type="number"
      value={props.value}
      min={props.min}
      max={props.max}
      step={props.step ?? 1}
      disabled={props.disabled}
      aria-describedby={props.describedBy}
      onChange={(e) => {
        const value = Number(e.currentTarget.value);
        if (Number.isFinite(value)) {
          props.onChange(Math.min(props.max, Math.max(props.min, value)));
        }
      }}
    />
  );
}

/** Props for {@link RangeInput}. */
export interface RangeInputProps {
  readonly id: string;
  readonly value: number;
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly onChange: (value: number) => void;
  readonly describedBy?: string;
  readonly disabled?: boolean;
  /** Text shown beside the slider, e.g. "1.5×". */
  readonly format?: (value: number) => string;
}

/** Slider with its current value shown beside it. */
export function RangeInput(props: RangeInputProps): JSX.Element {
  return (
    <span class="ui-range">
      <input
        id={props.id}
        type="range"
        min={props.min}
        max={props.max}
        step={props.step}
        value={props.value}
        disabled={props.disabled}
        aria-describedby={props.describedBy}
        aria-valuetext={props.format?.(props.value)}
        onInput={(e) => {
          const value = Number(e.currentTarget.value);
          if (Number.isFinite(value))
            props.onChange(Math.min(props.max, Math.max(props.min, value)));
        }}
      />
      <output for={props.id}>
        {props.format ? props.format(props.value) : String(props.value)}
      </output>
    </span>
  );
}

/** Props for {@link Switch}. */
export interface SwitchProps {
  readonly id: string;
  readonly label: string;
  readonly checked: boolean;
  readonly onChange: (checked: boolean) => void;
  readonly describedBy?: string;
}

/** On/off toggle with an inline label. */
export function Switch(props: SwitchProps): JSX.Element {
  return (
    <label class="ui-switch" for={props.id}>
      <input
        id={props.id}
        type="checkbox"
        role="switch"
        checked={props.checked}
        aria-describedby={props.describedBy}
        onChange={(e) => {
          props.onChange(e.currentTarget.checked);
        }}
      />
      <span class="ui-switch__track" aria-hidden="true" />
      <span>{props.label}</span>
    </label>
  );
}

/** One option of a {@link Segmented} control. */
export interface SegmentOption<T extends string> {
  readonly value: T;
  readonly label: string;
  /** A colored dot before the label; say what it means in text near the control. */
  readonly tone?: "ok" | "warn" | "danger" | undefined;
  /** A "?" badge after the label; the text is what it means, for screen readers. */
  readonly mark?: string | undefined;
}

/** Props for {@link Segmented}. */
export interface SegmentedProps<T extends string> {
  readonly name: string;
  readonly legend: string;
  readonly value: T;
  readonly options: readonly SegmentOption<T>[];
  readonly onChange: (value: T) => void;
}

/** Radio group rendered as a segmented control. */
export function Segmented<T extends string>(props: SegmentedProps<T>): JSX.Element {
  return (
    <div class="ui-segmented" role="radiogroup" aria-label={props.legend}>
      {props.options.map((option) => (
        <label key={option.value} data-tone={option.tone}>
          <input
            type="radio"
            name={props.name}
            value={option.value}
            checked={option.value === props.value}
            onChange={() => {
              props.onChange(option.value);
            }}
          />
          <span>
            {option.label}
            {option.mark ? (
              <b class="ui-segmented__mark" role="img" aria-label={option.mark}>
                ?
              </b>
            ) : null}
          </span>
        </label>
      ))}
    </div>
  );
}
