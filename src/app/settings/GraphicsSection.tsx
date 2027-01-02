import type { JSX } from "preact";
import { STYLE_IDS, STYLE_NAMES, type Settings, type StyleId } from "../../core";
import { Field, RangeInput, Section, Segmented, Switch } from "../../ui";
import type { SectionProps } from "./section-props";

/** What each quality preset changes (see `renderPixelRatio` and `setQuality`). */
const QUALITY_HINTS: Readonly<Record<Settings["graphics"]["quality"], string>> = {
  low: "Softer 3D picture at reduced resolution, no shadows. Fastest.",
  medium: "Sharp 3D picture, no shadows.",
  high: "Sharpest on high-resolution screens, with shadows. Slowest.",
};

/** The rendering style. Default is each world's own style (SCR-2431). */
function StyleAndRate({ draft, update }: SectionProps): JSX.Element {
  return (
    <>
      <div class="ui-field">
        <span class="ui-field__label">Style</span>
        <Segmented<StyleId | "default">
          name="style"
          legend="Style"
          wrap
          value={draft.graphics.styleChoice ?? "default"}
          options={[
            { value: "default", label: "Default" },
            ...STYLE_IDS.map((id) => ({ value: id, label: STYLE_NAMES[id] })),
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.styleChoice = v === "default" ? undefined : v));
          }}
        />
      </div>
    </>
  );
}

/** Settings → Display. */
export function GraphicsSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section title="Display">
      <div class="ui-field">
        <span class="ui-field__label" id="quality-label">
          Graphics quality
        </span>
        <Segmented
          name="quality"
          legend="Graphics quality"
          value={draft.graphics.quality}
          options={[
            { value: "low", label: "Low" },
            { value: "medium", label: "Medium" },
            { value: "high", label: "High" },
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.quality = v));
          }}
        />
        <span class="muted">{QUALITY_HINTS[draft.graphics.quality]}</span>
      </div>
      <div class="ui-field">
        <span class="ui-field__label">Frame rate limit</span>
        <Segmented
          name="fps-cap"
          legend="Frame rate limit"
          value={draft.graphics.fpsCap}
          options={[
            { value: "off", label: "Off" },
            { value: "60", label: "60" },
            { value: "30", label: "30" },
            { value: "auto", label: "Auto" },
          ]}
          onChange={(v) => {
            update((s) => (s.graphics.fpsCap = v));
          }}
        />
      </div>
      <StyleAndRate draft={draft} update={update} />
      <Switch
        id="low-walls"
        label="Low walls: show every wall at knee height"
        checked={draft.graphics.lowWalls}
        onChange={(v) => {
          update((s) => (s.graphics.lowWalls = v));
        }}
      />
      <Field
        id="camera-speed"
        label="Camera rotation speed"
        hint="How fast a drag turns the camera (1 = normal)."
      >
        <RangeInput
          id="camera-speed"
          value={draft.graphics.cameraRotationSpeed}
          min={0.25}
          max={3}
          step={0.05}
          format={(v) => `${v.toFixed(2)}×`}
          describedBy="camera-speed-hint"
          onChange={(v) => {
            update((s) => (s.graphics.cameraRotationSpeed = v));
          }}
        />
      </Field>
      <Switch
        id="perf-stats"
        label="Show performance stats"
        checked={draft.graphics.perfStats}
        onChange={(v) => {
          update((s) => (s.graphics.perfStats = v));
        }}
      />
    </Section>
  );
}
