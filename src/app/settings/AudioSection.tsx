import type { JSX } from "preact";
import { Field, RangeInput, Section, Switch } from "../../ui";
import type { SectionProps } from "./section-props";

const VOLUMES = [
  ["music", "Music"],
  ["effects", "Sound effects"],
  ["voices", "NPC voices"],
] as const;

/** Settings → Audio. */
export function AudioSection({ draft, update }: SectionProps): JSX.Element {
  return (
    <Section
      title="Audio"
      description="Menu music, and the sounds of worlds that have audio files."
    >
      <Switch
        id="mute"
        label="Mute all sound"
        checked={draft.audio.muted}
        onChange={(v) => {
          update((s) => (s.audio.muted = v));
        }}
      />
      {VOLUMES.map(([key, label]) => (
        <Field key={key} id={`volume-${key}`} label={`${label} volume`}>
          <RangeInput
            id={`volume-${key}`}
            value={draft.audio[key]}
            min={0}
            max={1}
            step={0.05}
            disabled={draft.audio.muted}
            format={(v) => `${String(Math.round(v * 100))}%`}
            onChange={(v) => {
              update((s) => (s.audio[key] = v));
            }}
          />
        </Field>
      ))}
    </Section>
  );
}
