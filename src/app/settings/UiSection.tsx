import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { UI_SCALES, type Settings, type UiArea } from "../../core";
import { autoUiScale } from "../../game";
import { Section } from "../../ui";
import type { AppServices } from "../composition-root";

/** The percentages the sliders step through. */
const STEPS = UI_SCALES.filter((v) => v !== "auto");

const AREA_LABELS: Readonly<Record<UiArea, string>> = {
  topLeft: "Top left",
  topRight: "Top right",
  bottomLeft: "Bottom left",
  bottomCenter: "Center bottom",
  bottomRight: "Bottom right",
};

/** Settings → UI, in a run only: the master UI scale and one per area of the screen (SCR-1462). */
export function UiSection(props: {
  readonly services: AppServices;
  readonly draft: Settings;
  readonly update: (change: (next: Settings) => void) => void;
}): JSX.Element {
  const { draft, update, services } = props;
  // Nothing appears at the bottom right on demand, so a change there shows a sample notice. It is
  // only a toast: the notification window and the log never see it.
  const sample = useRef<number | undefined>(undefined);
  const showSample = (): void => {
    if (sample.current !== undefined) services.status.dismiss(sample.current);
    sample.current = services.status.notify("info", "Test notification");
  };
  return (
    <Section title="UI scale" description="Each area's scale is on top of the master scale.">
      <ScaleRow
        id="ui-scale-master"
        label="Master UI Scale"
        value={draft.ui.scale}
        fallback={autoUiScale(window.innerWidth, window.innerHeight)}
        onChange={(v) => {
          update((s) => (s.ui.scale = v));
        }}
      />
      {(Object.keys(AREA_LABELS) as UiArea[]).map((area) => (
        <ScaleRow
          key={area}
          id={`ui-scale-${area}`}
          label={AREA_LABELS[area]}
          value={draft.ui.areas[area]}
          fallback="100"
          onChange={(v) => {
            update((s) => (s.ui.areas[area] = v));
            if (area === "bottomRight") showSample();
          }}
        />
      ))}
    </Section>
  );
}

/** A slider over the percentages with its "Auto" box, which disables it while ticked. */
function ScaleRow(props: {
  readonly id: string;
  readonly label: string;
  readonly value: Settings["ui"]["scale"];
  /** Where the slider stands while "Auto" is ticked, and what unticking it chooses. */
  readonly fallback: (typeof STEPS)[number];
  readonly onChange: (value: Settings["ui"]["scale"]) => void;
}): JSX.Element {
  const auto = props.value === "auto";
  const shown = props.value === "auto" ? props.fallback : props.value;
  return (
    <div class="scale-row">
      <label class="ui-field__label" for={props.id}>
        {props.label}
      </label>
      <div class="scale-row__slider">
        <input
          id={props.id}
          type="range"
          min={0}
          max={STEPS.length - 1}
          step={1}
          value={STEPS.indexOf(shown)}
          disabled={auto}
          aria-valuetext={`${shown}%`}
          onInput={(e) => {
            props.onChange(STEPS[Number(e.currentTarget.value)] ?? "100");
          }}
        />
        <div class="scale-row__ticks" aria-hidden="true">
          {STEPS.map((v) => (
            <span key={v} class={v === shown && !auto ? "is-chosen" : undefined}>
              {v}%
            </span>
          ))}
        </div>
      </div>
      <label class="scale-row__auto">
        <input
          type="checkbox"
          checked={auto}
          aria-label={`${props.label}: Auto`}
          onChange={(e) => {
            props.onChange(e.currentTarget.checked ? "auto" : props.fallback);
          }}
        />
        Auto
      </label>
    </div>
  );
}
